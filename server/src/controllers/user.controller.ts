import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { User } from '../models/user.model';
import { Sale } from '../models/sale.model';
import { createSalesmanSchema, updateSalesmanSchema } from '../validators/auth.validator';
import { ApiError } from '../utils/apiError';
import { logAudit } from '../utils/auditLogger';
import { escapeRegex } from '../utils/sanitize';

export async function getSalesmen(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { q, status, startDate, endDate } = req.query;
    const filter: any = { role: 'salesman' };

    if (status === 'active') {
      filter.isActive = true;
    } else if (status === 'inactive') {
      filter.isActive = false;
    }

    if (q && typeof q === 'string') {
      const escaped = escapeRegex(q);
      if (escaped) {
        filter.$or = [
          { name: { $regex: escaped, $options: 'i' } },
          { email: { $regex: escaped, $options: 'i' } },
          { phone: { $regex: escaped, $options: 'i' } },
        ];
      }
    }

    const salesmen = await User.find(filter).sort({ createdAt: -1 });

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    let periodStart: Date | undefined;
    let periodEnd: Date | undefined;

    if (startDate && typeof startDate === 'string') {
      periodStart = new Date(startDate.includes('T') ? startDate : `${startDate}T00:00:00`);
      periodStart.setHours(0, 0, 0, 0);
    }
    if (endDate && typeof endDate === 'string') {
      periodEnd = new Date(endDate.includes('T') ? endDate : `${endDate}T23:59:59.999`);
      periodEnd.setHours(23, 59, 59, 999);
    }

    // Aggregate sales performance per salesman
    const salesAgg = await Sale.aggregate([
      {
        $match: {
          status: { $in: ['completed', 'partially_returned'] },
        },
      },
      {
        $group: {
          _id: '$salesman',
          totalSalesAmount: { $sum: { $subtract: ['$total', { $ifNull: ['$refundedAmount', 0] }] } },
          customersHandled: { $sum: 1 },
          todaySalesAmount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gte: ['$createdAt', startOfToday] },
                    { $lte: ['$createdAt', endOfToday] },
                  ],
                },
                { $subtract: ['$total', { $ifNull: ['$refundedAmount', 0] }] },
                0,
              ],
            },
          },
          todayCustomersHandled: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gte: ['$createdAt', startOfToday] },
                    { $lte: ['$createdAt', endOfToday] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          periodSalesAmount: {
            $sum: {
              $cond: [
                periodStart && periodEnd
                  ? {
                      $and: [
                        { $gte: ['$createdAt', periodStart] },
                        { $lte: ['$createdAt', periodEnd] },
                      ],
                    }
                  : periodStart
                  ? { $gte: ['$createdAt', periodStart] }
                  : periodEnd
                  ? { $lte: ['$createdAt', periodEnd] }
                  : true,
                { $subtract: ['$total', { $ifNull: ['$refundedAmount', 0] }] },
                0,
              ],
            },
          },
          periodCustomersHandled: {
            $sum: {
              $cond: [
                periodStart && periodEnd
                  ? {
                      $and: [
                        { $gte: ['$createdAt', periodStart] },
                        { $lte: ['$createdAt', periodEnd] },
                      ],
                    }
                  : periodStart
                  ? { $gte: ['$createdAt', periodStart] }
                  : periodEnd
                  ? { $lte: ['$createdAt', periodEnd] }
                  : true,
                1,
                0,
              ],
            },
          },
          lastActiveAt: { $max: '$createdAt' },
        },
      },
    ]);

    const perfMap = new Map<string, any>();
    for (const item of salesAgg) {
      if (item._id) {
        perfMap.set(item._id.toString(), item);
      }
    }

    const data = salesmen.map((s) => {
      const perf = perfMap.get(s._id.toString());
      const totalSales = perf ? Number(perf.totalSalesAmount.toFixed(2)) : 0;
      const customers = perf ? perf.customersHandled : 0;
      const todaySales = perf ? Number(perf.todaySalesAmount.toFixed(2)) : 0;
      const todayCustomers = perf ? perf.todayCustomersHandled : 0;
      const periodSales = perf ? Number(perf.periodSalesAmount.toFixed(2)) : totalSales;
      const periodCustomers = perf ? perf.periodCustomersHandled : customers;
      const avgBill = customers > 0 ? Number((totalSales / customers).toFixed(2)) : 0;

      return {
        _id: s._id.toString(),
        name: s.name,
        phone: s.phone,
        email: s.email,
        role: s.role,
        isActive: s.isActive,
        createdAt: s.createdAt.toISOString(),
        updatedAt: s.updatedAt ? s.updatedAt.toISOString() : undefined,
        performance: {
          totalSalesAmount: totalSales,
          customersHandled: customers,
          todaySalesAmount: todaySales,
          todayCustomersHandled: todayCustomers,
          periodSalesAmount: periodSales,
          periodCustomersHandled: periodCustomers,
          avgBillAmount: avgBill,
          lastActiveAt: perf?.lastActiveAt ? perf.lastActiveAt.toISOString() : undefined,
        },
      };
    });

    res.status(200).json({
      success: true,
      data,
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

