import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { RestockRequest } from '../models/restockRequest.model';
import { Product } from '../models/product.model';
import { StockMovement } from '../models/stockMovement.model';
import {
  createRestockRequestSchema,
  reviewRestockRequestSchema,
  fulfillRestockRequestSchema,
} from '../validators/restockRequest.validator';
import { ApiError } from '../utils/apiError';
import { logAudit } from '../utils/auditLogger';

export async function getRestockRequests(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status, priority, page = '1', limit = '50' } = req.query;

    const filter: any = {};
    if (status && status !== 'all') {
      filter.status = status;
    }
    if (priority && priority !== 'all') {
      filter.priority = priority;
    }

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [requests, total, pendingCount, approvedCount, fulfilledCount] = await Promise.all([
      RestockRequest.find(filter)
        .populate({
          path: 'product',
          populate: { path: 'category', select: 'name' },
        })
        .populate('requestedBy', 'name email phone role')
        .populate('reviewedBy', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      RestockRequest.countDocuments(filter),
      RestockRequest.countDocuments({ status: 'pending' }),
      RestockRequest.countDocuments({ status: 'approved' }),
      RestockRequest.countDocuments({ status: 'fulfilled' }),
    ]);

    res.status(200).json({
      success: true,
      data: requests,
      summary: {
        total,
        pending: pendingCount,
        approved: approvedCount,
        fulfilled: fulfilledCount,
      },
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function createRestockRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    const { productId, requestedQty, priority, reason } = createRestockRequestSchema.parse(req.body);

    const product = await Product.findById(productId);
    if (!product) {
      throw ApiError.notFound('Product not found in catalog');
    }

    const newRequest = await RestockRequest.create({
      product: product._id,
      requestedQty,
      priority,
      reason,
      status: 'pending',
      requestedBy: req.user._id,
    });

    const populated = await RestockRequest.findById(newRequest._id)
      .populate({
        path: 'product',
        populate: { path: 'category', select: 'name' },
      })
      .populate('requestedBy', 'name email phone role');

    await logAudit({
      user: req.user._id,
      action: 'RESTOCK_REQUEST',
      entity: 'RestockRequest',
      entityId: newRequest._id.toString(),
      details: `${req.user.name} (${req.user.role}) submitted restock request for ${requestedQty} ${product.unit} of "${product.name}"`,
    });

    res.status(201).json({
      success: true,
      message: `Restock request for "${product.name}" submitted successfully for owner review`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
}

export async function reviewRestockRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    const { id } = req.params;
    const { status, ownerNotes } = reviewRestockRequestSchema.parse(req.body);

    const request = await RestockRequest.findById(id).populate('product');
    if (!request) {
      throw ApiError.notFound('Restock request not found');
    }

    if (request.status === 'fulfilled') {
      throw ApiError.badRequest('Cannot review an already fulfilled restock request');
    }

    const oldStatus = request.status;
    request.status = status;
    request.reviewedBy = new mongoose.Types.ObjectId(req.user._id);
    request.reviewedAt = new Date();
    if (ownerNotes !== undefined) {
      request.ownerNotes = ownerNotes;
    }

    await request.save();

    const populated = await RestockRequest.findById(request._id)
      .populate({
        path: 'product',
        populate: { path: 'category', select: 'name' },
      })
      .populate('requestedBy', 'name email phone role')
      .populate('reviewedBy', 'name email role');

    await logAudit({
      user: req.user._id,
      action: 'RESTOCK_REQUEST',
      entity: 'RestockRequest',
      entityId: request._id.toString(),
      before: { status: oldStatus },
      after: { status: request.status, ownerNotes },
      details: `Owner ${req.user.name} ${status} restock request for "${(request.product as any)?.name}"`,
    });

    res.status(200).json({
      success: true,
      message: `Restock request has been ${status}`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
}

export async function fulfillRestockRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    const { id } = req.params;
    const { receivedQty, unitCost, notes, batchNo, mfgDate, expDate } = fulfillRestockRequestSchema.parse(req.body);

    const request = await RestockRequest.findById(id).session(session);
    if (!request) {
      throw ApiError.notFound('Restock request not found');
    }

    if (request.status === 'fulfilled') {
      throw ApiError.badRequest('This restock request has already been fulfilled');
    }

    const product = await Product.findById(request.product).session(session);
    if (!product) {
      throw ApiError.notFound('Product associated with this request not found');
    }

    const oldStock = product.stock;
    const newStock = Math.round((oldStock + receivedQty) * 100) / 100;
    product.stock = newStock;

    if (unitCost !== undefined && unitCost > 0) {
      product.purchasePrice = unitCost;
    }
    if (batchNo && batchNo.trim()) {
      product.batchNo = batchNo.trim();
    }
    if (mfgDate && mfgDate.trim()) {
      product.mfgDate = new Date(mfgDate);
    }
    if (expDate && expDate.trim()) {
      product.expDate = new Date(expDate);
    }

    await product.save({ session });

    // Record stock movement ledger
    await StockMovement.create(
      [
        {
          product: product._id,
          type: 'purchase',
          qtyChange: receivedQty,
          balanceAfter: newStock,
          refId: request._id.toString(),
          reason: `Restock request fulfilled: +${receivedQty} ${product.unit}${notes ? ` (${notes})` : ''}`,
          user: req.user._id,
        },
      ],
      { session }
    );

    // Update restock request status
    request.status = 'fulfilled';
    request.fulfilledAt = new Date();
    request.reviewedBy = new mongoose.Types.ObjectId(req.user._id);
    request.reviewedAt = new Date();
    if (notes) {
      request.ownerNotes = notes;
    }
    await request.save({ session });

    await session.commitTransaction();

    await logAudit({
      user: req.user._id,
      action: 'PURCHASE_RECEIVED',
      entity: 'Product',
      entityId: product._id.toString(),
      before: { stock: oldStock },
      after: { stock: newStock },
      details: `Owner ${req.user.name} fulfilled restock request: added +${receivedQty} ${product.unit} to "${product.name}" (New Stock: ${newStock})`,
    });

    const populated = await RestockRequest.findById(request._id)
      .populate({
        path: 'product',
        populate: { path: 'category', select: 'name' },
      })
      .populate('requestedBy', 'name email phone role')
      .populate('reviewedBy', 'name email role');

    res.status(200).json({
      success: true,
      message: `Stock successfully replenished! Added +${receivedQty} ${product.unit} to "${product.name}". Current Stock: ${newStock}`,
      data: {
        request: populated,
        product,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
}

