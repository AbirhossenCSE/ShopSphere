import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Supplier } from '../models/supplier.model';
import { PurchaseOrder } from '../models/purchaseOrder.model';
import { createSupplierSchema, updateSupplierSchema } from '../validators/supplier.validator';
import { ApiError } from '../utils/apiError';
import { escapeRegex } from '../utils/sanitize';

export async function getSuppliers(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const suppliers = await Supplier.find().sort({ name: 1 });

    // Aggregate Purchase Order statistics for each supplier
    const poStats = await PurchaseOrder.aggregate([
      {
        $group: {
          _id: '$supplier',
          totalOrders: { $sum: 1 },
          totalSpend: { $sum: '$totalAmount' },
          lastOrderDate: { $max: '$createdAt' },
        },
      },
    ]);

    const statsMap = new Map<string, { totalOrders: number; totalSpend: number; lastOrderDate?: string }>();
    poStats.forEach((stat) => {
      if (stat._id) {
        statsMap.set(stat._id.toString(), {
          totalOrders: stat.totalOrders || 0,
          totalSpend: Math.round((stat.totalSpend || 0) * 100) / 100,
          lastOrderDate: stat.lastOrderDate,
        });
      }
    });

    const enriched = suppliers.map((sup) => {
      const stats = statsMap.get(sup._id.toString()) || { totalOrders: 0, totalSpend: 0 };
      return {
        ...sup.toObject(),
        totalOrders: stats.totalOrders,
        totalSpend: stats.totalSpend,
        lastOrderDate: stats.lastOrderDate,
      };
    });

    res.status(200).json({
      success: true,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
}

export async function getSupplierById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const [supplier, orders] = await Promise.all([
      Supplier.findById(id),
      PurchaseOrder.find({ supplier: id })
        .sort({ createdAt: -1 })
        .limit(20)
        .select('poNumber status totalAmount createdAt items orderedAt receivedAt'),
    ]);

    if (!supplier) {
      throw ApiError.notFound('Supplier not found');
    }

    const totalSpend = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    res.status(200).json({
      success: true,
      data: {
        ...supplier.toObject(),
        totalOrders: orders.length,
        totalSpend: Math.round(totalSpend * 100) / 100,
        recentOrders: orders,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function createSupplier(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createSupplierSchema.parse(req.body);

    const escapedName = escapeRegex(parsed.name);
    const existing = await Supplier.findOne({
      name: { $regex: `^${escapedName}$`, $options: 'i' },
    });
    if (existing) {
      throw ApiError.conflict('A supplier with this name already exists');
    }

    const supplier = await Supplier.create(parsed);

    res.status(201).json({
      success: true,
      message: 'Supplier created successfully',
      data: supplier,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateSupplier(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const parsed = updateSupplierSchema.parse(req.body);

    const supplier = await Supplier.findById(id);
    if (!supplier) {
      throw ApiError.notFound('Supplier not found');
    }

    if (parsed.name && parsed.name !== supplier.name) {
      const escapedName = escapeRegex(parsed.name);
      const existing = await Supplier.findOne({
        _id: { $ne: id },
        name: { $regex: `^${escapedName}$`, $options: 'i' },
      });
      if (existing) {
        throw ApiError.conflict('Another supplier already uses this name');
      }
      supplier.name = parsed.name;
    }

    if (parsed.phone) supplier.phone = parsed.phone;
    if (parsed.altPhone !== undefined) supplier.altPhone = parsed.altPhone;
    if (parsed.contactPerson !== undefined) supplier.contactPerson = parsed.contactPerson;
    if (parsed.contactDesignation !== undefined) supplier.contactDesignation = parsed.contactDesignation;
    if (parsed.email !== undefined) supplier.email = parsed.email;
    if (parsed.address !== undefined) supplier.address = parsed.address;
    if (parsed.city !== undefined) supplier.city = parsed.city;
    if (parsed.tradeLicense !== undefined) supplier.tradeLicense = parsed.tradeLicense;
    if (parsed.suppliedBrands !== undefined) supplier.suppliedBrands = parsed.suppliedBrands;
    if (parsed.paymentTerms !== undefined) supplier.paymentTerms = parsed.paymentTerms;
    if (parsed.bankInfo !== undefined) supplier.bankInfo = parsed.bankInfo;
    if (parsed.status !== undefined) supplier.status = parsed.status;
    if (parsed.notes !== undefined) supplier.notes = parsed.notes;

    await supplier.save();

    res.status(200).json({
      success: true,
      message: 'Supplier updated successfully',
      data: supplier,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteSupplier(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const supplier = await Supplier.findById(id);
    if (!supplier) {
      throw ApiError.notFound('Supplier not found');
    }

    // Check if supplier has any purchase orders
    const poCount = await PurchaseOrder.countDocuments({ supplier: id });
    if (poCount > 0) {
      throw ApiError.badRequest(
        `Cannot delete supplier. ${poCount} purchase order(s) are linked to this supplier.`
      );
    }

    await Supplier.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Supplier deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}
