import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Product } from '../models/product.model';
import { StockMovement } from '../models/stockMovement.model';
import { manualAdjustmentSchema, stockMovementQuerySchema } from '../validators/inventory.validator';
import { ApiError } from '../utils/apiError';
import { logAudit } from '../utils/auditLogger';

export async function getLowStockProducts(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Find all active products where stock is at or below minimum level
    const products = await Product.find({
      isActive: true,
      $expr: { $lte: ['$stock', '$minStock'] },
    })
      .populate('category', 'name')
      .sort({ stock: 1 });

    const outOfStock: any[] = [];
    const lowStock: any[] = [];

    for (const prod of products) {
      // Suggested restock quantity: (minStock * 2) - current stock
      const suggestedRestockQty = Math.max(1, Math.round(prod.minStock * 2 - prod.stock));

      const itemWithSuggestion = {
        ...prod.toObject(),
        suggestedRestockQty,
      };

      if (prod.stock <= 0) {
        outOfStock.push(itemWithSuggestion);
      } else {
        lowStock.push(itemWithSuggestion);
      }
    }

    res.status(200).json({
      success: true,
      data: {
        totalAlerts: products.length,
        outOfStockCount: outOfStock.length,
        lowStockCount: lowStock.length,
        outOfStock,
        lowStock,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function adjustStock(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { productId, qtyChange, reason } = manualAdjustmentSchema.parse(req.body);

    const product = await Product.findById(productId).session(session);
    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    const currentStock = product.stock;
    const newStock = Number((currentStock + qtyChange).toFixed(3));

    if (newStock < 0) {
      throw ApiError.badRequest(
        `Cannot reduce stock below 0. Current available stock is ${currentStock} ${product.unit}.`
      );
    }

    // Update product stock
    product.stock = newStock;
    await product.save({ session });

    // Record immutable stock movement in ledger
    const [movement] = await StockMovement.create(
      [
        {
          product: product._id,
          type: 'adjustment',
          qtyChange,
          balanceAfter: newStock,
          reason,
          user: req.user!._id,
        },
      ],
      { session }
    );

    // Record audit log
    await logAudit({
      user: req.user!._id,
      action: 'STOCK_ADJUSTMENT',
      entity: 'Product',
      entityId: product._id.toString(),
      before: { stock: currentStock },
      after: { stock: newStock },
      details: `Manual adjustment of ${qtyChange > 0 ? '+' : ''}${qtyChange} ${product.unit}. Reason: ${reason}`,
      session,
    });

    await session.commitTransaction();

    res.status(200).json({
      success: true,
      message: `Stock adjusted successfully for ${product.name}`,
      data: {
        product: {
          _id: product._id,
          name: product.name,
          sku: product.sku,
          unit: product.unit,
          previousStock: currentStock,
          newStock: product.stock,
        },
        movement,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
}

export async function getStockMovements(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsedQuery = stockMovementQuerySchema.parse(req.query);
    const { productId, type, page, limit } = parsedQuery;
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (productId) filter.product = productId;
    if (type) filter.type = type;

    const [movements, total] = await Promise.all([
      StockMovement.find(filter)
        .populate('product', 'name sku unit')
        .populate('user', 'name role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      StockMovement.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    res.status(200).json({
      success: true,
      data: {
        items: movements,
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

export async function getInventorySummary(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const summary = await Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalStockUnits: { $sum: '$stock' },
          totalInventoryCostValue: { $sum: { $multiply: ['$stock', '$purchasePrice'] } },
          totalInventoryRetailValue: { $sum: { $multiply: ['$stock', '$sellingPrice'] } },
          outOfStockCount: {
            $sum: { $cond: [{ $lte: ['$stock', 0] }, 1, 0] },
          },
          lowStockCount: {
            $sum: {
              $cond: [
                {
                  $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$minStock'] }],
                },
                1,
                0,
              ],
            },
          },
          inStockCount: {
            $sum: { $cond: [{ $gt: ['$stock', '$minStock'] }, 1, 0] },
          },
        },
      },
    ]);

    const result = summary[0] || {
      totalProducts: 0,
      totalStockUnits: 0,
      totalInventoryCostValue: 0,
      totalInventoryRetailValue: 0,
      outOfStockCount: 0,
      lowStockCount: 0,
      inStockCount: 0,
    };

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

