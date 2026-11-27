import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { ProductReturn } from '../models/productReturn.model';
import { Product } from '../models/product.model';
import { Supplier } from '../models/supplier.model';
import { StockMovement } from '../models/stockMovement.model';
import { createProductReturnSchema } from '../validators/productReturn.validator';
import { ApiError } from '../utils/apiError';
import { logAudit } from '../utils/auditLogger';
import { escapeRegex } from '../utils/sanitize';

export async function createProductReturn(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const parsed = createProductReturnSchema.parse(req.body);

    const product = await Product.findById(parsed.productId).session(session);
    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    let supplierName = parsed.supplierName;
    if (parsed.supplierId) {
      const sup = await Supplier.findById(parsed.supplierId).session(session);
      if (sup) {
        supplierName = sup.name;
      }
    }

    const unitPrice =
      parsed.unitPrice !== undefined
        ? parsed.unitPrice
        : parsed.returnType === 'customer_return'
        ? product.sellingPrice
        : product.purchasePrice;

    const totalAmount =
      parsed.totalAmount !== undefined
        ? parsed.totalAmount
        : Number((parsed.quantity * unitPrice).toFixed(2));

    let restockedToInventory = false;

    if (parsed.returnType === 'customer_return') {
      // If condition is resellable and user requested restock, restore stock
      if (parsed.condition === 'resellable' && parsed.restockToInventory !== false) {
        product.stock = Number((product.stock + parsed.quantity).toFixed(3));
        await product.save({ session });
        restockedToInventory = true;

        await StockMovement.create(
          [
            {
              product: product._id,
              type: 'adjustment',
              qtyChange: parsed.quantity,
              balanceAfter: product.stock,
              refId: parsed.invoiceNo || 'CUSTOMER_RETURN',
              reason: `Customer return restocked (${parsed.reason})`,
              user: req.user!._id,
            },
          ],
          { session }
        );
      } else {
        // Returned damaged or expired from customer: log audit without restoring active stock
        restockedToInventory = false;
      }
    } else if (parsed.returnType === 'supplier_return') {
      // Returning expired/defective product back to supplier: deduct from inventory
      if (product.stock >= parsed.quantity) {
        product.stock = Number((product.stock - parsed.quantity).toFixed(3));
        await product.save({ session });

        await StockMovement.create(
          [
            {
              product: product._id,
              type: 'adjustment',
              qtyChange: -parsed.quantity,
              balanceAfter: product.stock,
              refId: parsed.batchNo || 'SUPPLIER_RETURN',
              reason: `Expired/defective return to supplier: ${supplierName || 'Vendor'} (${parsed.reason})`,
              user: req.user!._id,
            },
          ],
          { session }
        );
      }
    }

    const [returnDoc] = await ProductReturn.create(
      [
        {
          returnType: parsed.returnType,
          product: product._id,
          productName: product.name,
          sku: product.sku,
          unit: product.unit,
          quantity: parsed.quantity,
          unitPrice,
          totalAmount,
          invoiceNo: parsed.invoiceNo,
          customerPhone: parsed.customerPhone,
          supplier: parsed.supplierId,
          supplierName,
          batchNo: parsed.batchNo,
          expiryDate: parsed.expiryDate ? new Date(parsed.expiryDate) : undefined,
          reason: parsed.reason,
          condition: parsed.condition,
          restockedToInventory,
          handledBy: req.user!._id,
        },
      ],
      { session }
    );

    await session.commitTransaction();

    const populated = await ProductReturn.findById(returnDoc._id)
      .populate('handledBy', 'name role')
      .populate('supplier', 'name phone');

    await logAudit({
      user: req.user!._id,
      action: 'STOCK_ADJUSTMENT',
      entity: 'ProductReturn',
      entityId: returnDoc._id.toString(),
      details: `${parsed.returnType} for ${product.name} (Qty: ${parsed.quantity})`,
    });

    res.status(201).json({
      success: true,
      message: `${
        parsed.returnType === 'customer_return' ? 'Customer' : 'Supplier'
      } return recorded successfully`,
      data: populated,
    });
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
}

export async function getProductReturns(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { returnType, startDate, endDate, q } = req.query;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 30));
    const skip = (page - 1) * limit;

    const filter: any = {};

    if (returnType && (returnType === 'customer_return' || returnType === 'supplier_return')) {
      filter.returnType = returnType;
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        filter.createdAt.$gte = new Date(startDate as string);
      }
      if (endDate) {
        const end = new Date(endDate as string);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    if (q && typeof q === 'string' && q.trim()) {
      const escapedQ = escapeRegex(q);
      if (escapedQ) {
        filter.$or = [
          { productName: { $regex: escapedQ, $options: 'i' } },
          { sku: { $regex: escapedQ, $options: 'i' } },
          { invoiceNo: { $regex: escapedQ, $options: 'i' } },
          { customerPhone: { $regex: escapedQ, $options: 'i' } },
          { supplierName: { $regex: escapedQ, $options: 'i' } },
          { batchNo: { $regex: escapedQ, $options: 'i' } },
        ];
      }
    }

    const [items, total] = await Promise.all([
      ProductReturn.find(filter)
        .populate('handledBy', 'name role')
        .populate('supplier', 'name phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      ProductReturn.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    res.status(200).json({
      success: true,
      data: {
        items,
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

export async function deleteProductReturn(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const doc = await ProductReturn.findById(id);
    if (!doc) {
      throw ApiError.notFound('Return record not found');
    }

    await ProductReturn.findByIdAndDelete(id);

    await logAudit({
      user: req.user!._id,
      action: 'STOCK_ADJUSTMENT',
      entity: 'ProductReturn',
      entityId: id,
      details: `Deleted return record for ${doc.productName}`,
    });

    res.status(200).json({
      success: true,
      message: 'Return record deleted',
    });
  } catch (error) {
    next(error);
  }
}
