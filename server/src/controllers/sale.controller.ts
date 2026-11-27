import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Sale } from '../models/sale.model';
import { Product } from '../models/product.model';
import { Customer, calculateTier } from '../models/customer.model';
import { StockMovement } from '../models/stockMovement.model';
import { ProductReturn } from '../models/productReturn.model';
import { createSaleSchema, voidSaleSchema, processSaleReturnSchema } from '../validators/sale.validator';
import { ApiError } from '../utils/apiError';
import { logAudit } from '../utils/auditLogger';
import { escapeRegex } from '../utils/sanitize';

// Generate sequential or timestamped Invoice Number: INV-YYYYMMDD-XXXX
function generateInvoiceNo(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `INV-${dateStr}-${randomPart}`;
}

// Data Privacy Helper: Strips cost & calculates profit if owner
export function sanitizeSaleForRole(saleDoc: any, isOwner: boolean): any {
  if (!saleDoc) return null;
  const sale = saleDoc.toObject ? saleDoc.toObject() : JSON.parse(JSON.stringify(saleDoc));

  let totalCost = 0;
  const sanitizedItems = (sale.items || []).map((it: any) => {
    const rawItem = it.toObject ? it.toObject() : { ...it };
    const itemSubtotalCost = Number(((rawItem.unitCost || 0) * rawItem.qty).toFixed(2));
    totalCost += itemSubtotalCost;

    if (!isOwner) {
      delete rawItem.unitCost;
      if (rawItem.product && typeof rawItem.product === 'object') {
        delete rawItem.product.purchasePrice;
      }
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

        const effectivePrice = (updatedProduct.isClearance && updatedProduct.clearancePrice && updatedProduct.clearancePrice > 0)
          ? updatedProduct.clearancePrice
          : (updatedProduct.isClearance && updatedProduct.clearanceDiscountPercent && updatedProduct.clearanceDiscountPercent > 0)
            ? Number((updatedProduct.sellingPrice * (1 - updatedProduct.clearanceDiscountPercent / 100)).toFixed(2))
            : updatedProduct.sellingPrice;

        const lineSubtotal = Number((qty * effectivePrice).toFixed(2));

        // Capture price and cost snapshots at the exact moment of sale
        snapshots.push({
          product: updatedProduct._id,
          name: updatedProduct.name,
          sku: updatedProduct.sku,
          unit: updatedProduct.unit,
          qty,
          unitPrice: effectivePrice,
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
      const subtotalAfterPromo = Number((subtotal - discount).toFixed(2));

      // Customer Lookup & Loyalty Points Processing
      let customerDoc: any = null;
      if (parsed.customerId) {
        customerDoc = await Customer.findById(parsed.customerId).session(session);
      } else if (parsed.customerPhone && parsed.customerPhone.trim()) {
        const trimmedPhone = parsed.customerPhone.trim();
        customerDoc = await Customer.findOne({ phone: trimmedPhone }).session(session);
        if (!customerDoc && parsed.customerName && parsed.customerName.trim()) {
          customerDoc = new Customer({
            name: parsed.customerName.trim(),
            phone: trimmedPhone,
            points: 0,
            totalSpent: 0,
            visitCount: 0,
            tier: 'regular',
          });
          await customerDoc.save({ session });
        }
      }

      // Loyalty Points Redemption (1 point = ৳1 discount)
      let pointsRedeemed = Math.max(0, Math.floor(parsed.pointsRedeemed || 0));
      let pointsDiscount = 0;

      if (pointsRedeemed > 0) {
        if (!customerDoc) {
          throw ApiError.badRequest('Cannot redeem loyalty points without a valid customer profile.');
        }
        if (pointsRedeemed > customerDoc.points) {
          throw ApiError.badRequest(
            `Customer only has ${customerDoc.points} points available (requested ${pointsRedeemed}).`
          );
        }
        // Cap points discount so total doesn't become negative
        pointsRedeemed = Math.min(pointsRedeemed, Math.floor(subtotalAfterPromo));
        pointsDiscount = pointsRedeemed; // 1 point = ৳1 discount
      }

      const total = Number(Math.max(0, subtotalAfterPromo - pointsDiscount).toFixed(2));

      if (parsed.paidAmount < total) {
        throw ApiError.badRequest(
          `Paid amount (৳${parsed.paidAmount.toFixed(2)}) is less than total payable bill (৳${total.toFixed(2)})`
        );
      }

      const changeAmount = Number((parsed.paidAmount - total).toFixed(2));

      // Loyalty Points Accrual: 1 point earned for every 100 Taka spent
      const pointsEarned = customerDoc ? Math.floor(total / 100) : 0;
      let customerPointsBalance = customerDoc ? customerDoc.points : 0;

      if (customerDoc) {
        customerPointsBalance = customerDoc.points - pointsRedeemed + pointsEarned;
        customerDoc.points = customerPointsBalance;
        customerDoc.totalSpent = Number((customerDoc.totalSpent + total).toFixed(2));
        customerDoc.visitCount = (customerDoc.visitCount || 0) + 1;
        customerDoc.tier = calculateTier(customerDoc.totalSpent);
        await customerDoc.save({ session });
      }

      // Create the Sale record atomically
      const [sale] = await Sale.create(
        [
          {
            invoiceNo,
            salesman: req.user!._id,
            customer: customerDoc ? customerDoc._id : undefined,
            customerPhone: customerDoc ? customerDoc.phone : (parsed.customerPhone?.trim() || undefined),
            customerName: customerDoc ? customerDoc.name : (parsed.customerName?.trim() || undefined),
            items: snapshots,
            subtotal,
            discount,
            discountType: parsed.discountType || 'flat',
            discountValue: parsed.discountValue || 0,
            pointsEarned,
            pointsRedeemed,
            pointsDiscount,
            customerPointsBalance,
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
      const escapedQ = escapeRegex(q);
      if (escapedQ) {
        filter.$or = [
          { invoiceNo: { $regex: escapedQ, $options: 'i' } },
          { customerPhone: { $regex: escapedQ, $options: 'i' } },
        ];
      }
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

    // Revert loyalty points and spent amount if customer profile is linked
    if (sale.customer || sale.customerPhone) {
      const customerFilter: any[] = [];
      if (sale.customer) customerFilter.push({ _id: sale.customer });
      if (sale.customerPhone) customerFilter.push({ phone: sale.customerPhone });

      const customer = await Customer.findOne({ $or: customerFilter }).session(session);
      if (customer) {
        const earned = sale.pointsEarned || 0;
        const redeemed = sale.pointsRedeemed || 0;
        // Restore redeemed points and deduct earned points
        customer.points = Math.max(0, customer.points - earned + redeemed);
        customer.totalSpent = Math.max(0, Number((customer.totalSpent - sale.total).toFixed(2)));
        customer.visitCount = Math.max(0, customer.visitCount - 1);
        customer.tier = calculateTier(customer.totalSpent);
        await customer.save({ session });
      }
    }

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

export async function returnSaleItems(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { id } = req.params;
    const parsed = processSaleReturnSchema.parse(req.body);

    const sale = await Sale.findById(id).session(session);
    if (!sale) {
      throw ApiError.notFound('Sale receipt not found');
    }

    if (sale.status === 'voided') {
      throw ApiError.badRequest(`This sale was already voided/cancelled on ${sale.voidedAt?.toLocaleDateString()}`);
    }

    let totalRefundAmount = 0;
    const processedReturns: any[] = [];

    // Calculate discount ratio on sale for exact proportionate line refund
    const discountRatio = sale.subtotal > 0 ? (sale.discount / sale.subtotal) : 0;

    for (const returnItem of parsed.items) {
      // Find matching item in sale
      const saleItem = sale.items.find(
        (it) => it.product.toString() === returnItem.productId
      );

      if (!saleItem) {
        throw ApiError.badRequest(`Product was not found in invoice ${sale.invoiceNo}`);
      }

      const alreadyReturned = saleItem.returnedQty || 0;
      const remainingReturnable = Number((saleItem.qty - alreadyReturned).toFixed(3));

      if (returnItem.quantity > remainingReturnable + 0.0001) {
        throw ApiError.badRequest(
          `Cannot return ${returnItem.quantity} for "${saleItem.name}". Only ${remainingReturnable} remaining returnable.`
        );
      }

      // Proportional unit price after sale discount
      const effectiveUnitPrice = Number((saleItem.unitPrice * (1 - discountRatio)).toFixed(2));
      const lineRefund = Number((effectiveUnitPrice * returnItem.quantity).toFixed(2));
      totalRefundAmount = Number((totalRefundAmount + lineRefund).toFixed(2));

      // Update returnedQty on sale item
      saleItem.returnedQty = Number((alreadyReturned + returnItem.quantity).toFixed(3));

      // Check condition and restock
      const condition = returnItem.condition || 'resellable';
      const shouldRestock = condition === 'resellable' && returnItem.restockToInventory !== false;
      let restockedToInventory = false;

      const product = await Product.findById(returnItem.productId).session(session);

      if (shouldRestock && product) {
        product.stock = Number((product.stock + returnItem.quantity).toFixed(3));
        await product.save({ session });
        restockedToInventory = true;

        await StockMovement.create(
          [
            {
              product: product._id,
              type: 'adjustment',
              qtyChange: returnItem.quantity,
              balanceAfter: product.stock,
              refId: sale.invoiceNo,
              reason: `Customer return restocked: ${saleItem.name} (${returnItem.reason || parsed.reason})`,
              user: req.user!._id,
            },
          ],
          { session }
        );
      } else if (product && condition !== 'resellable') {
        // Damaged / Expired return: log stock movement noting damaged return without adding to active stock
        await StockMovement.create(
          [
            {
              product: product._id,
              type: 'adjustment',
              qtyChange: 0,
              balanceAfter: product.stock,
              refId: sale.invoiceNo,
              reason: `Customer return (${condition}): ${saleItem.name} (${returnItem.reason || parsed.reason}) - NOT restocked`,
              user: req.user!._id,
            },
          ],
          { session }
        );
      }

      // Create ProductReturn record for the Reports system (Returns & Expiry tab)
      const [productReturnDoc] = await ProductReturn.create(
        [
          {
            returnType: 'customer_return',
            product: saleItem.product,
            productName: saleItem.name,
            sku: saleItem.sku,
            unit: saleItem.unit,
            quantity: returnItem.quantity,
            unitPrice: effectiveUnitPrice,
            totalAmount: lineRefund,
            invoiceNo: sale.invoiceNo,
            customerPhone: sale.customerPhone,
            reason: returnItem.reason || parsed.reason,
            condition,
            restockedToInventory,
            handledBy: req.user!._id,
          },
        ],
        { session }
      );

      // Add to sale returnsHistory
      if (!sale.returnsHistory) sale.returnsHistory = [];
      sale.returnsHistory.push({
        returnDocId: productReturnDoc._id,
        productId: saleItem.product as any,
        productName: saleItem.name,
        qty: returnItem.quantity,
        unitPrice: effectiveUnitPrice,
        refundAmount: lineRefund,
        reason: returnItem.reason || parsed.reason,
        condition,
        restockedToInventory,
        returnedAt: new Date(),
        handledBy: req.user!._id as any,
      });

      processedReturns.push({
        name: saleItem.name,
        sku: saleItem.sku,
        qty: returnItem.quantity,
        refund: lineRefund,
        restocked: restockedToInventory,
      });
    }

    // Update sale refundedAmount
    sale.refundedAmount = Number(((sale.refundedAmount || 0) + totalRefundAmount).toFixed(2));

    // Check if ALL items in the sale are now fully returned
    const allItemsFullyReturned = sale.items.every(
      (it) => (it.returnedQty || 0) >= it.qty - 0.0001
    );

    if (allItemsFullyReturned) {
      sale.status = 'voided';
      sale.voidReason = `All items returned: ${parsed.reason}`;
      sale.voidedAt = new Date();
      sale.voidedBy = req.user!._id as any;
    } else {
      sale.status = 'partially_returned';
    }

    await sale.save({ session });

    // Log Audit
    await logAudit({
      user: req.user!._id,
      action: allItemsFullyReturned ? 'SALE_VOIDED' : 'STOCK_ADJUSTMENT',
      entity: 'Sale',
      entityId: sale._id.toString(),
      details: `Customer return on invoice ${sale.invoiceNo} (Refund: ৳${totalRefundAmount.toFixed(2)}). Items: ${processedReturns.map((r) => `${r.name} x${r.qty}`).join(', ')}. Reason: ${parsed.reason}`,
      session,
    });

    await session.commitTransaction();

    const populated = await Sale.findById(sale._id)
      .populate('salesman', 'name phone role')
      .populate('voidedBy', 'name');

    const responseData = sanitizeSaleForRole(populated, req.user!.role === 'owner');

    res.status(200).json({
      success: true,
      message: `Return processed successfully! Refund payable to customer: ৳${totalRefundAmount.toFixed(2)}`,
      data: {
        sale: responseData,
        refundAmount: totalRefundAmount,
        refundMethod: parsed.refundMethod || sale.paymentMethod,
        returnedItems: processedReturns,
        isFullyVoided: allItemsFullyReturned,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
}
