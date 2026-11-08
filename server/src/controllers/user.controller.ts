import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { User } from '../models/user.model';
import { createSalesmanSchema, updateSalesmanSchema } from '../validators/auth.validator';
import { ApiError } from '../utils/apiError';
import { logAudit } from '../utils/auditLogger';

export async function getSalesmen(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { q, status } = req.query;
    const filter: any = { role: 'salesman' };

    if (status === 'active') {
      filter.isActive = true;
    } else if (status === 'inactive') {
      filter.isActive = false;
    }

    if (q && typeof q === 'string') {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } },
      ];
    }

    const salesmen = await User.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: salesmen,
    });
  } catch (error) {
    next(error);
  }
}

export async function getSalesmanById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const salesman = await User.findOne({ _id: id, role: 'salesman' });

    if (!salesman) {
      throw ApiError.notFound('Salesman not found');
    }

    res.status(200).json({
      success: true,
      data: salesman,
    });
  } catch (error) {
    next(error);
  }
}

export async function createSalesman(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { name, phone, email, password } = createSalesmanSchema.parse(req.body);

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      throw ApiError.conflict('A user with this email or username already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newSalesman = await User.create({
      name,
      phone,
      email: email.toLowerCase(),
      passwordHash,
      role: 'salesman',
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: 'Salesman created successfully',
      data: newSalesman,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateSalesman(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const parsed = updateSalesmanSchema.parse(req.body);

    const salesman = await User.findOne({ _id: id, role: 'salesman' });
    if (!salesman) {
      throw ApiError.notFound('Salesman not found');
    }

    const oldStatus = salesman.isActive;

    if (parsed.name) salesman.name = parsed.name;
    if (parsed.phone) salesman.phone = parsed.phone;
    if (typeof parsed.isActive === 'boolean') salesman.isActive = parsed.isActive;

    if (parsed.password) {
      const salt = await bcrypt.genSalt(10);
      salesman.passwordHash = await bcrypt.hash(parsed.password, salt);
    }

    await salesman.save();

    if (typeof parsed.isActive === 'boolean' && parsed.isActive !== oldStatus) {
      await logAudit({
        user: req.user!._id,
        action: 'STAFF_STATUS_CHANGE',
        entity: 'User',
        entityId: salesman._id.toString(),
        before: { isActive: oldStatus },
        after: { isActive: salesman.isActive },
        details: `Salesman "${salesman.name}" status changed to ${salesman.isActive ? 'Active' : 'Inactive'}`,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Salesman updated successfully',
      data: salesman,
    });
  } catch (error) {
    next(error);
  }
}

