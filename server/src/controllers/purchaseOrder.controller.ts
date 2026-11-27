import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { PurchaseOrder } from '../models/purchaseOrder.model';
import { Supplier } from '../models/supplier.model';
import { Product } from '../models/product.model';
import { StockMovement } from '../models/stockMovement.model';
import { RestockRequest } from '../models/restockRequest.model';
import {
  createPurchaseOrderSchema,
  receivePurchaseOrderSchema,
  updatePoStatusSchema,
} from '../validators/purchaseOrder.validator';
import { ApiError } from '../utils/apiError';
import { logAudit } from '../utils/auditLogger';
import { escapeRegex } from '../utils/sanitize';

// Generate sequential or timestamped PO Number: PO-YYYYMMDD-XXXX
function generatePoNumber(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `PO-${dateStr}-${randomPart}`;
}

export async function getPurchaseOrders(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const skip = (page - 1) * limit;

    const { status, supplier, q } = req.query;

    const filter: any = {};
    if (status && typeof status === 'string') {
      filter.status = status;
    }
    if (supplier && typeof supplier === 'string' && /^[0-9a-fA-F]{24}$/.test(supplier)) {
      filter.supplier = supplier;
    }
    if (q && typeof q === 'string' && q.trim()) {
      const escaped = escapeRegex(q);
      if (escaped) {
        filter.poNumber = { $regex: escaped, $options: 'i' };
      }
    }

    const [orders, total] = await Promise.all([
      PurchaseOrder.find(filter)
        .populate('supplier', 'name phone')
        .populate('createdBy', 'name role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      PurchaseOrder.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    res.status(200).json({
      success: true,
      data: {
        items: orders,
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

export async function getPurchaseOrderById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const order = await PurchaseOrder.findById(id)
      .populate('supplier', 'name phone address notes')
      .populate('createdBy', 'name role')
      .populate('items.product', 'name sku unit stock purchasePrice');

    if (!order) {
      throw ApiError.notFound('Purchase order not found');
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

export async function createPurchaseOrder(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createPurchaseOrderSchema.parse(req.body);

    // Verify supplier exists
    const supplier = await Supplier.findById(parsed.supplierId);
    if (!supplier) {
      throw ApiError.badRequest('Referenced supplier does not exist');
    }

    // Verify all products exist and construct order items
    let totalAmount = 0;
    const formattedItems: any[] = [];

    for (const item of parsed.items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        throw ApiError.badRequest(`Product ID "${item.productId}" does not exist`);
      }

      const totalCost = Number((item.qtyOrdered * item.unitCost).toFixed(2));
      totalAmount += totalCost;

      formattedItems.push({
        product: product._id,
        productName: product.name,
        qtyOrdered: item.qtyOrdered,
        qtyReceived: 0,
        unitCost: item.unitCost,
        totalCost,
      });
    }

    const poNumber = generatePoNumber();

    const purchaseOrder = await PurchaseOrder.create({
      poNumber,
      supplier: supplier._id,
      items: formattedItems,
      status: parsed.status,
      totalAmount: Number(totalAmount.toFixed(2)),
      notes: parsed.notes,
      createdBy: req.user!._id,
      orderedAt: new Date(),
    });

    const populated = await PurchaseOrder.findById(purchaseOrder._id)
      .populate('supplier', 'name phone')
      .populate('createdBy', 'name');

    res.status(201).json({
      success: true,
      message: `Purchase Order ${poNumber} created successfully`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
}

export async function updatePurchaseOrderStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const { status } = updatePoStatusSchema.parse(req.body);

    const order = await PurchaseOrder.findById(id);
    if (!order) {
      throw ApiError.notFound('Purchase order not found');
    }

    if (order.status === 'received') {
      throw ApiError.badRequest('Cannot change status of an order that has already been fully received');
    }

    if (order.status === 'cancelled') {
      throw ApiError.badRequest('This purchase order is already cancelled');
    }

    order.status = status;
    await order.save();

    res.status(200).json({
      success: true,
      message: `Purchase order status updated to ${status}`,
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

export async function receiveGoods(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { id } = req.params;
    const { items: receivedItemsInput } = receivePurchaseOrderSchema.parse(req.body);

    const order = await PurchaseOrder.findById(id).session(session);
    if (!order) {
      throw ApiError.notFound('Purchase order not found');
    }

    const previousStatus = order.status;

    if (order.status === 'cancelled') {
      throw ApiError.badRequest('Cannot receive goods for a cancelled purchase order');
    }

    if (order.status === 'received') {
      throw ApiError.badRequest('This purchase order has already been fully received');
    }

    const updatedProductsList: any[] = [];

    // Process each received item atomically
    for (const recItem of receivedItemsInput) {
      const orderItem = order.items.find(
        (it) => it.product.toString() === recItem.productId
      );

      if (!orderItem) {
        throw ApiError.badRequest(
          `Product ID "${recItem.productId}" is not part of this purchase order`
        );
      }

      const remainingQty = Number((orderItem.qtyOrdered - orderItem.qtyReceived).toFixed(3));
      if (recItem.qtyReceived > remainingQty) {
        throw ApiError.badRequest(
          `Cannot receive ${recItem.qtyReceived} units of "${orderItem.productName}". Maximum remaining to receive is ${remainingQty}.`
        );
      }

      // Update PO item received quantity
      orderItem.qtyReceived = Number((orderItem.qtyReceived + recItem.qtyReceived).toFixed(3));

      // Fetch product and update its stock
      const product = await Product.findById(recItem.productId).session(session);
      if (!product) {
        throw ApiError.notFound(`Product "${orderItem.productName}" not found in database`);
      }

      const previousStock = product.stock;
      product.stock = Number((product.stock + recItem.qtyReceived).toFixed(3));

      // Update purchase cost price if newUnitCost provided (PO-5)
      if (recItem.newUnitCost !== undefined && recItem.newUnitCost >= 0) {
        product.purchasePrice = recItem.newUnitCost;
      }

      // Update batch and expiry information if provided
      if (recItem.batchNo && recItem.batchNo.trim()) {
        product.batchNo = recItem.batchNo.trim();
      }
      if (recItem.mfgDate && recItem.mfgDate.trim()) {
        product.mfgDate = new Date(recItem.mfgDate);
      }
      if (recItem.expDate && recItem.expDate.trim()) {
        product.expDate = new Date(recItem.expDate);
      }

      await product.save({ session });

      // Automatically fulfill any pending/approved salesman restock requests for this product
      await RestockRequest.updateMany(
        {
          product: product._id,
          status: { $in: ['pending', 'approved'] },
        },
        {
          $set: {
            status: 'fulfilled',
            fulfilledAt: new Date(),
            reviewedBy: req.user!._id,
            ownerNotes: `Auto-fulfilled via received goods on PO ${order.poNumber}`,
          },
        },
        { session }
      );

      // Record immutable stock movement in ledger (INV-2, PO-4)
      await StockMovement.create(
        [
          {
            product: product._id,
            type: 'purchase',
            qtyChange: recItem.qtyReceived,
            balanceAfter: product.stock,
            refId: order.poNumber,
            reason: `Restock received from PO ${order.poNumber}`,
            user: req.user!._id,
          },
        ],
        { session }
      );

      updatedProductsList.push({
        _id: product._id,
        name: product.name,
        sku: product.sku,
        unit: product.unit,
        previousStock,
        newStock: product.stock,
        purchasePrice: product.purchasePrice,
      });
    }

    // Evaluate PO status completion
    const isFullyReceived = order.items.every(
      (it) => it.qtyReceived >= it.qtyOrdered
    );

    if (isFullyReceived) {
      order.status = 'received';
      order.receivedAt = new Date();
    } else {
      order.status = 'partially_received';
    }

    await order.save({ session });

    // Record audit log
    await logAudit({
      user: req.user!._id,
      action: 'PURCHASE_RECEIVED',
      entity: 'PurchaseOrder',
      entityId: order._id.toString(),
      before: { status: previousStatus },
      after: { status: order.status },
      details: `Goods received for ${order.poNumber}. Total items received: ${receivedItemsInput.length}`,
      session,
    });

    await session.commitTransaction();

    res.status(200).json({
      success: true,
      message: isFullyReceived
        ? `Purchase Order ${order.poNumber} fully received. Stock updated successfully.`
        : `Goods received partially for PO ${order.poNumber}. Stock updated successfully.`,
      data: {
        order,
        updatedProducts: updatedProductsList,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
}
