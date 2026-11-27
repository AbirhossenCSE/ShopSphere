import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Customer, calculateTier } from '../models/customer.model';
import { Sale } from '../models/sale.model';
import { sanitizeSaleForRole } from './sale.controller';
import { createCustomerSchema, updateCustomerSchema } from '../validators/customer.validator';
import { ApiError } from '../utils/apiError';
import { escapeRegex } from '../utils/sanitize';

export async function getCustomers(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string, 10) || 20));
    const search = ((req.query.search as string) || '').trim();
    const tier = (req.query.tier as string) || '';

    const filter: Record<string, any> = {};

    if (search) {
      const escaped = escapeRegex(search);
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { phone: { $regex: escaped, $options: 'i' } },
      ];
    }

    if (tier && ['regular', 'silver', 'gold', 'platinum'].includes(tier)) {
      filter.tier = tier;
    }

    const total = await Customer.countDocuments(filter);
    const customers = await Customer.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      data: customers,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit) || 1,
        limit,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getCustomerByPhone(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const phone = (req.params.phone || '').trim();
    if (!phone) {
      throw ApiError.badRequest('Phone number is required');
    }

    const customer = await Customer.findOne({ phone });
    if (!customer) {
      res.status(404).json({
        success: false,
        message: 'Customer not found with this phone number',
        data: null,
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: customer,
    });
  } catch (error) {
    next(error);
  }
}

export async function getCustomerById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const isOwner = req.user?.role === 'owner';
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      throw ApiError.notFound('Customer not found');
    }

    // Fetch recent sales for this customer
    const recentSales = await Sale.find({
      $or: [{ customer: customer._id }, { customerPhone: customer.phone }],
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('salesman', 'name role');

    const sanitizedSales = recentSales.map((sale) => sanitizeSaleForRole(sale, isOwner));

    res.status(200).json({
      success: true,
      data: {
        ...customer.toObject(),
        recentSales: sanitizedSales,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function createCustomer(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createCustomerSchema.parse(req.body);

    const existing = await Customer.findOne({ phone: parsed.phone });
    if (existing) {
      throw ApiError.conflict(`A customer with phone number "${parsed.phone}" already exists.`);
    }

    const customer = await Customer.create({
      name: parsed.name,
      phone: parsed.phone,
      email: parsed.email || undefined,
      address: parsed.address || undefined,
      notes: parsed.notes || undefined,
      points: 0,
      totalSpent: 0,
      visitCount: 0,
      tier: 'regular',
    });

    res.status(201).json({
      success: true,
      message: 'Customer profile created successfully',
      data: customer,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateCustomer(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = updateCustomerSchema.parse(req.body);

    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      throw ApiError.notFound('Customer not found');
    }

    if (parsed.phone && parsed.phone !== customer.phone) {
      const conflict = await Customer.findOne({
        phone: parsed.phone,
        _id: { $ne: customer._id },
      });
      if (conflict) {
        throw ApiError.conflict(`Another customer already has the phone number "${parsed.phone}".`);
      }
      customer.phone = parsed.phone;
    }

    if (parsed.name) customer.name = parsed.name;
    if (parsed.email !== undefined) customer.email = parsed.email || undefined;
    if (parsed.address !== undefined) customer.address = parsed.address || undefined;
    if (parsed.notes !== undefined) customer.notes = parsed.notes || undefined;

    await customer.save();

    res.status(200).json({
      success: true,
      message: 'Customer profile updated successfully',
      data: customer,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteCustomer(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      throw ApiError.notFound('Customer not found');
    }

    await Customer.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Customer profile deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}
