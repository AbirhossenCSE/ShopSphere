import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Sale } from '../models/sale.model';
import { Product } from '../models/product.model';
import { StockMovement } from '../models/stockMovement.model';
import { createSaleSchema, voidSaleSchema } from '../validators/sale.validator';
import { ApiError } from '../utils/apiError';
import { logAudit } from '../utils/auditLogger';

// Generate sequential or timestamped Invoice Number: INV-YYYYMMDD-XXXX
function generateInvoiceNo(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `INV-${dateStr}-${randomPart}`;
}

// Data Privacy Helper: Strips cost & calculates profit if owner
function sanitizeSaleForRole(saleDoc: any, isOwner: boolean): any {
  if (!saleDoc) return null;
  const sale = saleDoc.toObject ? saleDoc.toObject() : JSON.parse(JSON.stringify(saleDoc));

  let totalCost = 0;
  const sanitizedItems = (sale.items || []).map((it: any) => {
    const rawItem = it.toObject ? it.toObject() : { ...it };
    const itemSubtotalCost = Number(((rawItem.unitCost || 0) * rawItem.qty).toFixed(2));
    totalCost += itemSubtotalCost;

    if (!isOwner) {
      delete rawItem.unitCost;
      return rawItem;
    }
    return rawItem;
  });

  sale.items = sanitizedItems;

  if (isOwner) {
    sale.totalCost = Number(totalCost.toFixed(2));
    sale.profit = Number((sale.total - totalCost).toFixed(2));
  } else {
    delete sale.totalCost;
    delete sale.profit;
  }

  return sale;
}

export async function createSale(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const parsed = createSaleSchema.parse(req.body);

  // Group quantities if identical products are submitted in different rows
  const aggregatedItemsMap = new Map<string, number>();
  for (const it of parsed.items) {
    const current = aggregatedItemsMap.get(it.productId) || 0;
    aggregatedItemsMap.set(it.productId, Number((current + it.qty).toFixed(3)));
  }

  const invoiceNo = generateInvoiceNo();
  const MAX_RETRIES = 3;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const snapshots: any[] = [];

      // Atomically check and deduct stock for each product with concurrency control
      for (const [productId, qty] of aggregatedItemsMap.entries()) {
        // Atomic conditional update: { _id, isActive: true, stock: { $gte: qty } }
        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: productId,
            isActive: true,
            stock: { $gte: qty },
          },
          {
            $inc: { stock: -qty },
          },
          {
            session,
            new: true,
          }
        );

        // If null, either product doesn't exist, is deactivated, or stock was insufficient
        if (!updatedProduct) {
          const existingProd = await Product.findById(productId).session(session);
          if (!existingProd) {
            throw ApiError.notFound(`Product with ID "${productId}" was not found`);
          }
          if (!existingProd.isActive) {
            throw ApiError.badRequest(`Product "${existingProd.name}" is currently deactivated`);
          }
          // Stock collision / insufficient stock detected!
          throw ApiError.conflict(
            `Insufficient stock for "${existingProd.name}". Available stock: ${existingProd.stock} ${existingProd.unit}, requested quantity: ${qty} ${existingProd.unit}.`
          );
        }

        const lineSubtotal = Number((qty * updatedProduct.sellingPrice).toFixed(2));

        // Capture price and cost snapshots at the exact moment of sale
        snapshots.push({
          product: updatedProduct._id,
          name: updatedProduct.name,
          sku: updatedProduct.sku,
          unit: updatedProduct.unit,
          qty,
          unitPrice: updatedProduct.sellingPrice,
          unitCost: updatedProduct.purchasePrice,
          subtotal: lineSubtotal,
        });

        // Record immutable StockMovement ledger entry
        await StockMovement.create(
          [
            {
              product: updatedProduct._id,
              type: 'sale',
              qtyChange: -qty,
              balanceAfter: updatedProduct.stock,
              refId: invoiceNo,
              reason: 'POS Sale',
              user: req.user!._id,
            },
          ],
          { session }
        );
      }

      // Bill & Payment Calculations
      const subtotal = Number(
        snapshots.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2)
      );

      let rawDiscount = parsed.discount || 0;
      if (parsed.discountType === 'percent') {
        const percentVal = parsed.discountValue ?? 0;
        rawDiscount = Number(((subtotal * percentVal) / 100).toFixed(2));
      } else if (parsed.discountValue && parsed.discountValue > 0) {
        rawDiscount = parsed.discountValue;
      }

      const discount = Number(Math.min(rawDiscount, subtotal).toFixed(2));
      const total = Number((subtotal - discount).toFixed(2));

      if (parsed.paidAmount < total) {
        throw ApiError.badRequest(
          `Paid amount (৳${parsed.paidAmount.toFixed(2)}) is less than total payable bill (৳${total.toFixed(2)})`
        );
      }

      const changeAmount = Number((parsed.paidAmount - total).toFixed(2));

      // Create the Sale record atomically
      const [sale] = await Sale.create(
        [
          {
            invoiceNo,
            salesman: req.user!._id,
            customerPhone: parsed.customerPhone || undefined,
            customerName: parsed.customerName || undefined,
            items: snapshots,
            subtotal,
            discount,
            discountType: parsed.discountType || 'flat',
            discountValue: parsed.discountValue || 0,
            total,
            paymentMethod: parsed.paymentMethod,
            paidAmount: parsed.paidAmount,
            changeAmount,
            status: 'completed',
          },
        ],
        { session }
      );

      await session.commitTransaction();

      const populated = await Sale.findById(sale._id).populate('salesman', 'name phone role');
      const responseData = sanitizeSaleForRole(populated, req.user!.role === 'owner');

      res.status(201).json({
        success: true,
        message: `Sale ${invoiceNo} completed successfully`,
        data: responseData,
      });
      return;
    } catch (error: any) {
      await session.abortTransaction();

      const isWriteConflict =
        error?.code === 112 ||
        error?.errorLabels?.has?.('TransientTransactionError') ||
        error?.errorResponse?.code === 112 ||
        (error?.message && error.message.toLowerCase().includes('write conflict'));

      if (isWriteConflict && attempt < MAX_RETRIES) {
        // Exponential jitter retry for high-concurrency race condition
        await new Promise((resolve) => setTimeout(resolve, 60 * attempt));
        continue;
      }

      if (isWriteConflict) {
        next(
          ApiError.conflict(
            'Another POS counter is currently processing a sale on these products. Please retry.'
          )
        );
        return;
      }

      next(error);
      return;
    } finally {
      session.endSession();
    }
  }
}

export async function getSales(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const skip = (page - 1) * limit;

    const { q, status, paymentMethod, salesman, startDate, endDate } = req.query;

    const filter: any = {};

    // Data Privacy: Salesmen can ONLY view their own sales
    if (req.user!.role === 'salesman') {
      filter.salesman = req.user!._id;
    } else if (salesman && typeof salesman === 'string' && /^[0-9a-fA-F]{24}$/.test(salesman)) {
      filter.salesman = salesman;
    }

    if (status && typeof status === 'string') {
      filter.status = status;
    }

    if (paymentMethod && typeof paymentMethod === 'string') {
      filter.paymentMethod = paymentMethod;
    }

    if (q && typeof q === 'string' && q.trim()) {
      const escapedQ = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { invoiceNo: { $regex: escapedQ, $options: 'i' } },
        { customerPhone: { $regex: escapedQ, $options: 'i' } },
      ];
    }

    // Date range filter
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate && typeof startDate === 'string') {
        const start = new Date(startDate.includes('T') ? startDate : `${startDate}T00:00:00`);
        start.setHours(0, 0, 0, 0);
        filter.createdAt.$gte = start;
      }
      if (endDate && typeof endDate === 'string') {
        const end = new Date(endDate.includes('T') ? endDate : `${endDate}T23:59:59.999`);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const [sales, total] = await Promise.all([
      Sale.find(filter)
        .populate('salesman', 'name phone role')
        .populate('voidedBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Sale.countDocuments(filter),
    ]);

    const isOwner = req.user!.role === 'owner';
    const sanitizedSales = sales.map((s) => sanitizeSaleForRole(s, isOwner));
    const totalPages = Math.ceil(total / limit) || 1;

    res.status(200).json({
      success: true,
      data: {
        items: sanitizedSales,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getSaleById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const sale = await Sale.findById(id)
      .populate('salesman', 'name phone role')
      .populate('voidedBy', 'name');

    if (!sale) {
      throw ApiError.notFound('Sale receipt not found');
    }

    // Privacy rule: Salesman can only view their own sale receipts
    if (
      req.user!.role === 'salesman' &&
      sale.salesman._id.toString() !== req.user!._id.toString()
    ) {
      throw ApiError.forbidden('You are only authorized to view your own sales');
    }

    const responseData = sanitizeSaleForRole(sale, req.user!.role === 'owner');

    res.status(200).json({
      success: true,
      data: responseData,
    });
  } catch (error) {
    next(error);
  }
}

export async function getSaleByInvoice(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { invoiceNo } = req.params;

    const sale = await Sale.findOne({ invoiceNo: invoiceNo.trim().toUpperCase() })
      .populate('salesman', 'name phone role')
      .populate('voidedBy', 'name');

    if (!sale) {
      throw ApiError.notFound(`Invoice "${invoiceNo}" was not found`);
    }

    // Privacy rule
    if (
      req.user!.role === 'salesman' &&
      sale.salesman._id.toString() !== req.user!._id.toString()
    ) {
      throw ApiError.forbidden('You are only authorized to view your own sales');
    }

    const responseData = sanitizeSaleForRole(sale, req.user!.role === 'owner');

    res.status(200).json({
      success: true,
      data: responseData,
    });
  } catch (error) {
    next(error);
  }
}

export async function voidSale(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { id } = req.params;
    const { reason } = voidSaleSchema.parse(req.body);

    const sale = await Sale.findById(id).session(session);
    if (!sale) {
      throw ApiError.notFound('Sale receipt not found');
    }

    if (sale.status === 'voided') {
      throw ApiError.badRequest(
        `This sale has already been voided on ${sale.voidedAt?.toISOString()} by another admin`
      );
    }

    // Atomically restore product stock and log to StockMovement ledger
    for (const it of sale.items) {
      const updatedProduct = await Product.findByIdAndUpdate(
        it.product,
        {
          $inc: { stock: it.qty },
        },
        {
          session,
          new: true,
        }
      );

      await StockMovement.create(
        [
          {
            product: it.product,
            type: 'void',
            qtyChange: it.qty,
            balanceAfter: updatedProduct ? updatedProduct.stock : 0,
            refId: sale.invoiceNo,
            reason: `Void Sale ${sale.invoiceNo}: ${reason}`,
            user: req.user!._id,
          },
        ],
        { session }
      );
    }

    sale.status = 'voided';
    sale.voidReason = reason;
    sale.voidedAt = new Date();
    sale.voidedBy = req.user!._id as any;

    await sale.save({ session });

    // Record audit log for voided sale
    await logAudit({
      user: req.user!._id,
      action: 'SALE_VOIDED',
      entity: 'Sale',
      entityId: sale._id.toString(),
      before: { status: 'completed', total: sale.total },
      after: { status: 'voided', voidReason: reason },
      details: `Voided sale ${sale.invoiceNo} (৳${sale.total}). Reason: ${reason}`,
      session,
    });

    await session.commitTransaction();

    const populated = await Sale.findById(sale._id)
      .populate('salesman', 'name phone role')
      .populate('voidedBy', 'name');

    const responseData = sanitizeSaleForRole(populated, true);

    res.status(200).json({
      success: true,
      message: `Sale ${sale.invoiceNo} voided successfully and items returned to inventory stock`,
      data: responseData,
    });
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
}
