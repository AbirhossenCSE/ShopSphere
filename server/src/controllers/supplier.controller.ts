import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Supplier } from '../models/supplier.model';
import { PurchaseOrder } from '../models/purchaseOrder.model';
import { createSupplierSchema, updateSupplierSchema } from '../validators/supplier.validator';
import { ApiError } from '../utils/apiError';

export async function getSuppliers(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const suppliers = await Supplier.find().sort({ name: 1 });
    res.status(200).json({
      success: true,
      data: suppliers,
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
    const supplier = await Supplier.findById(id);
    if (!supplier) {
      throw ApiError.notFound('Supplier not found');
    }

    res.status(200).json({
      success: true,
      data: supplier,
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

    const existing = await Supplier.findOne({
      name: { $regex: `^${parsed.name}$`, $options: 'i' },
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
      const existing = await Supplier.findOne({
        _id: { $ne: id },
        name: { $regex: `^${parsed.name}$`, $options: 'i' },
      });
      if (existing) {
        throw ApiError.conflict('Another supplier already uses this name');
      }
      supplier.name = parsed.name;
    }

    if (parsed.phone) supplier.phone = parsed.phone;
    if (parsed.address !== undefined) supplier.address = parsed.address;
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
