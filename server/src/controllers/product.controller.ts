import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Product } from '../models/product.model';
import { Category } from '../models/category.model';
import { StockMovement } from '../models/stockMovement.model';
import { createProductSchema, updateProductSchema, setClearanceSchema } from '../validators/product.validator';
import { ApiError } from '../utils/apiError';
import { logAudit } from '../utils/auditLogger';
import { escapeRegex } from '../utils/sanitize';

export async function getProducts(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const isOwner = req.user?.role === 'owner';
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const skip = (page - 1) * limit;

    const { q, category, stockStatus, expiryStatus, sort } = req.query;

    const filter: any = {};

    // By default, salesmen only see active products; owners see all unless specified
    if (!isOwner) {
      filter.isActive = true;
    } else if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === 'true';
    }

    // Category filter
    if (category && typeof category === 'string' && /^[0-9a-fA-F]{24}$/.test(category)) {
      filter.category = category;
    }

    // Keyword search on name, SKU, or brand
    if (q && typeof q === 'string' && q.trim()) {
      const escaped = escapeRegex(q);
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { sku: { $regex: escaped, $options: 'i' } },
        { brand: { $regex: escaped, $options: 'i' } },
      ];
    }

    // Stock status filter
    if (stockStatus === 'in_stock') {
      filter.$expr = { $gt: ['$stock', '$minStock'] };
    } else if (stockStatus === 'low_stock') {
      filter.$expr = {
        $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$minStock'] }],
      };
    } else if (stockStatus === 'out_of_stock') {
      filter.stock = { $lte: 0 };
    }

    // Expiry status filter
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    if (expiryStatus === 'expired') {
      filter.expDate = { $lt: startOfToday };
    } else if (expiryStatus === 'within_7_days') {
      const day7 = new Date(startOfToday.getTime() + 7 * 86400000);
      day7.setHours(23, 59, 59, 999);
      filter.expDate = { $gte: startOfToday, $lte: day7 };
    } else if (expiryStatus === 'within_15_days') {
      const day15 = new Date(startOfToday.getTime() + 15 * 86400000);
      day15.setHours(23, 59, 59, 999);
      filter.expDate = { $gte: startOfToday, $lte: day15 };
    } else if (expiryStatus === 'within_30_days') {
      const day30 = new Date(startOfToday.getTime() + 30 * 86400000);
      day30.setHours(23, 59, 59, 999);
      filter.expDate = { $gte: startOfToday, $lte: day30 };
    } else if (expiryStatus === 'clearance') {
      filter.isClearance = true;
    }

    // Sorting
    let sortOptions: any = { createdAt: -1 };
    if (sort === 'name_asc') sortOptions = { name: 1 };
    else if (sort === 'name_desc') sortOptions = { name: -1 };
    else if (sort === 'price_asc') sortOptions = { sellingPrice: 1 };
    else if (sort === 'price_desc') sortOptions = { sellingPrice: -1 };
    else if (sort === 'stock_asc') sortOptions = { stock: 1 };
    else if (sort === 'stock_desc') sortOptions = { stock: -1 };
    else if (sort === 'exp_asc') sortOptions = { expDate: 1 };
    else if (sort === 'exp_desc') sortOptions = { expDate: -1 };

    // Query builder with data privacy protection:
    // Salesmen CANNOT see purchasePrice!
    const query = Product.find(filter)
      .populate('category', 'name')
      .sort(sortOptions)
      .skip(skip)
      .limit(limit);

    if (!isOwner) {
      query.select('-purchasePrice');
    }

    const [items, total] = await Promise.all([
      query.exec(),
      Product.countDocuments(filter),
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

export async function getProductById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const isOwner = req.user?.role === 'owner';

    // Support finding by MongoDB _id OR by exact SKU (barcode lookup)
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);
    const filter = isObjectId ? { _id: id } : { sku: id.toUpperCase() };

    const query = Product.findOne(filter).populate('category', 'name');

    // Data privacy: Hide purchasePrice for salesmen
    if (!isOwner) {
      query.select('-purchasePrice');
    }

    const product = await query.exec();
    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function createProduct(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createProductSchema.parse(req.body);

    // Verify SKU uniqueness
    const existingSku = await Product.findOne({ sku: parsed.sku });
    if (existingSku) {
      throw ApiError.conflict(`Product with SKU/Barcode "${parsed.sku}" already exists`);
    }

    // Verify Category exists
    const categoryExists = await Category.findById(parsed.category);
    if (!categoryExists) {
      throw ApiError.badRequest('Referenced category does not exist');
    }

    const product = await Product.create({
      ...parsed,
      mfgDate: parsed.mfgDate ? new Date(parsed.mfgDate) : undefined,
      expDate: parsed.expDate ? new Date(parsed.expDate) : undefined,
      isClearance: parsed.isClearance || false,
      clearanceDiscountPercent: parsed.clearanceDiscountPercent,
      clearancePrice: parsed.clearancePrice,
      clearanceReason: parsed.clearanceReason,
      isActive: true,
    });

    if (product.stock > 0) {
      await StockMovement.create({
        product: product._id,
        type: 'purchase',
        qtyChange: product.stock,
        balanceAfter: product.stock,
        reason: 'Initial stock on product creation',
        refId: 'NEW_PRODUCT',
        user: req.user!._id,
      });
    }

    const populated = await Product.findById(product._id).populate('category', 'name');

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateProduct(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const parsed = updateProductSchema.parse(req.body);

    const product = await Product.findById(id);
    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    // If SKU is being updated, verify it doesn't conflict
    if (parsed.sku && parsed.sku !== product.sku) {
      const existingSku = await Product.findOne({
        _id: { $ne: id },
        sku: parsed.sku,
      });
      if (existingSku) {
        throw ApiError.conflict(`Product with SKU "${parsed.sku}" already exists`);
      }
      product.sku = parsed.sku;
    }

    // If Category is being updated, verify it exists
    if (parsed.category && parsed.category !== product.category.toString()) {
      const categoryExists = await Category.findById(parsed.category);
      if (!categoryExists) {
        throw ApiError.badRequest('Referenced category does not exist');
      }
      product.category = categoryExists._id as any;
    }

    const oldPurchasePrice = product.purchasePrice;
    const oldSellingPrice = product.sellingPrice;

    if (parsed.name) product.name = parsed.name;
    if (parsed.brand !== undefined) product.brand = parsed.brand;
    if (parsed.unit) product.unit = parsed.unit;
    if (parsed.purchasePrice !== undefined) product.purchasePrice = parsed.purchasePrice;
    if (parsed.sellingPrice !== undefined) product.sellingPrice = parsed.sellingPrice;
    if (parsed.stock !== undefined) product.stock = parsed.stock;
    if (parsed.minStock !== undefined) product.minStock = parsed.minStock;
    if (parsed.batchNo !== undefined) product.batchNo = parsed.batchNo;
    if (parsed.mfgDate !== undefined) product.mfgDate = parsed.mfgDate ? new Date(parsed.mfgDate) : undefined;
    if (parsed.expDate !== undefined) product.expDate = parsed.expDate ? new Date(parsed.expDate) : undefined;
    if (parsed.shelfLocation !== undefined) product.shelfLocation = parsed.shelfLocation;
    if (parsed.description !== undefined) product.description = parsed.description;
    if (parsed.isClearance !== undefined) product.isClearance = parsed.isClearance;
    if (parsed.clearanceDiscountPercent !== undefined) product.clearanceDiscountPercent = parsed.clearanceDiscountPercent;
    if (parsed.clearancePrice !== undefined) product.clearancePrice = parsed.clearancePrice;
    if (parsed.clearanceReason !== undefined) product.clearanceReason = parsed.clearanceReason;
    if (parsed.isActive !== undefined) product.isActive = parsed.isActive;

    await product.save();

    // Audit log if pricing was changed
    if (
      (parsed.purchasePrice !== undefined && parsed.purchasePrice !== oldPurchasePrice) ||
      (parsed.sellingPrice !== undefined && parsed.sellingPrice !== oldSellingPrice)
    ) {
      await logAudit({
        user: req.user!._id,
        action: 'PRICE_CHANGE',
        entity: 'Product',
        entityId: product._id.toString(),
        before: { purchasePrice: oldPurchasePrice, sellingPrice: oldSellingPrice },
        after: { purchasePrice: product.purchasePrice, sellingPrice: product.sellingPrice },
        details: `Prices updated for "${product.name}"`,
      });
    }
    const populated = await Product.findById(product._id).populate('category', 'name');

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteProduct(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const product = await Product.findById(id);
    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    // Soft delete product so past transactions & receipts remain intact
    product.isActive = false;
    await product.save();

    res.status(200).json({
      success: true,
      message: 'Product deactivated successfully',
    });
  } catch (error) {
    next(error);
  }
}

export async function getExpiryAlerts(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const isOwner = req.user?.role === 'owner';
    const window = (req.query.window as string) || 'all'; // 'all', 'expired', '7', '15', '30', 'clearance'
    const q = req.query.q as string;
    const category = req.query.category as string;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

    const baseFilter: any = {
      isActive: true,
      expDate: { $ne: null, $exists: true },
    };

    if (category && /^[0-9a-fA-F]{24}$/.test(category)) {
      baseFilter.category = category;
    }

    if (q && typeof q === 'string' && q.trim()) {
      const escaped = escapeRegex(q);
      baseFilter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { sku: { $regex: escaped, $options: 'i' } },
        { brand: { $regex: escaped, $options: 'i' } },
      ];
    }

    const query = Product.find(baseFilter)
      .populate('category', 'name')
      .sort({ expDate: 1 });

    if (!isOwner) {
      query.select('-purchasePrice');
    }

    const products = await query.exec();

    let expiredCount = 0;
    let within7DaysCount = 0;
    let within15DaysCount = 0;
    let within30DaysCount = 0;
    let activeClearanceCount = 0;
    let totalStockValueAtRisk = 0;

    const items: any[] = [];

    for (const prod of products) {
      if (!prod.expDate) continue;

      const exp = new Date(prod.expDate);
      const diffMs = exp.getTime() - startOfToday.getTime();
      const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      let status: 'expired' | 'within_7_days' | 'within_15_days' | 'within_30_days' | 'safe';

      if (daysRemaining < 0) {
        status = 'expired';
        expiredCount++;
      } else if (daysRemaining <= 7) {
        status = 'within_7_days';
        within7DaysCount++;
      } else if (daysRemaining <= 15) {
        status = 'within_15_days';
        within15DaysCount++;
      } else if (daysRemaining <= 30) {
        status = 'within_30_days';
        within30DaysCount++;
      } else {
        status = 'safe';
      }

      if (prod.isClearance) {
        activeClearanceCount++;
      }

      const itemStock = prod.stock || 0;
      const valueAtRisk = daysRemaining <= 30 ? Number((itemStock * prod.sellingPrice).toFixed(2)) : 0;
      if (daysRemaining <= 30 && itemStock > 0) {
        totalStockValueAtRisk += valueAtRisk;
      }

      const itemDto = {
        _id: prod._id,
        name: prod.name,
        sku: prod.sku,
        brand: prod.brand,
        category: prod.category,
        unit: prod.unit,
        stock: prod.stock,
        minStock: prod.minStock,
        sellingPrice: prod.sellingPrice,
        purchasePrice: isOwner ? prod.purchasePrice : undefined,
        expDate: prod.expDate.toISOString(),
        mfgDate: prod.mfgDate ? prod.mfgDate.toISOString() : undefined,
        batchNo: prod.batchNo,
        shelfLocation: prod.shelfLocation,
        daysRemaining,
        status,
        isClearance: prod.isClearance || false,
        clearanceDiscountPercent: prod.clearanceDiscountPercent,
        clearancePrice: prod.clearancePrice,
        clearanceReason: prod.clearanceReason,
        stockValueAtRisk: Number((itemStock * prod.sellingPrice).toFixed(2)),
      };

      if (window === 'expired' && status !== 'expired') continue;
      if (window === '7' && status !== 'within_7_days') continue;
      if (window === '15' && status !== 'within_15_days') continue;
      if (window === '30' && status !== 'within_30_days') continue;
      if (window === 'clearance' && !prod.isClearance) continue;

      if (window === 'all' || daysRemaining <= 30) {
        items.push(itemDto);
      }
    }

    res.status(200).json({
      success: true,
      data: {
        totalExpiring: expiredCount + within7DaysCount + within15DaysCount + within30DaysCount,
        expiredCount,
        within7DaysCount,
        within15DaysCount,
        within30DaysCount,
        activeClearanceCount,
        totalStockValueAtRisk: Number(totalStockValueAtRisk.toFixed(2)),
        items,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function setProductClearance(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const parsed = setClearanceSchema.parse(req.body);

    const product = await Product.findById(id);
    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    const previousClearance = {
      isClearance: product.isClearance,
      clearanceDiscountPercent: product.clearanceDiscountPercent,
      clearancePrice: product.clearancePrice,
    };

    product.isClearance = parsed.isClearance;

    if (parsed.isClearance) {
      if (parsed.clearanceDiscountPercent !== undefined && parsed.clearanceDiscountPercent > 0) {
        product.clearanceDiscountPercent = parsed.clearanceDiscountPercent;
        product.clearancePrice = Number((product.sellingPrice * (1 - parsed.clearanceDiscountPercent / 100)).toFixed(2));
      } else if (parsed.clearancePrice !== undefined && parsed.clearancePrice > 0) {
        product.clearancePrice = parsed.clearancePrice;
        product.clearanceDiscountPercent = Number((((product.sellingPrice - parsed.clearancePrice) / product.sellingPrice) * 100).toFixed(1));
      } else {
        product.clearanceDiscountPercent = 20;
        product.clearancePrice = Number((product.sellingPrice * 0.8).toFixed(2));
      }
      product.clearanceReason = parsed.clearanceReason || 'Near Expiry Clearance Sale';
    } else {
      product.clearanceDiscountPercent = undefined;
      product.clearancePrice = undefined;
      product.clearanceReason = undefined;
    }

    await product.save();

    await logAudit({
      user: req.user!._id,
      action: parsed.isClearance ? 'CLEARANCE_SALE_APPLIED' : 'CLEARANCE_SALE_REMOVED',
      entity: 'Product',
      entityId: product._id.toString(),
      before: previousClearance,
      after: {
        isClearance: product.isClearance,
        clearanceDiscountPercent: product.clearanceDiscountPercent,
        clearancePrice: product.clearancePrice,
        clearanceReason: product.clearanceReason,
      },
      details: parsed.isClearance
        ? `Clearance sale activated for "${product.name}" (${product.clearanceDiscountPercent}% OFF, ৳${product.clearancePrice})`
        : `Clearance sale removed for "${product.name}"`,
    });

    const populated = await Product.findById(product._id).populate('category', 'name');

    res.status(200).json({
      success: true,
      message: parsed.isClearance ? 'Clearance sale enabled successfully' : 'Clearance sale disabled successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
}

