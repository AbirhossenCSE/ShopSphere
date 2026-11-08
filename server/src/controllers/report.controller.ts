import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Sale } from '../models/sale.model';
import { Product } from '../models/product.model';

// Helper to get start and end of a date
function getDateRange(startDate?: string, endDate?: string) {
  const filter: any = {};
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) {
      filter.createdAt.$gte = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }
  return filter;
}

// 1. Dashboard Live Summary
export async function getDashboardSummary(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    // Sales metrics for today
    const [todaySalesAgg, topProductsTodayAgg, inventoryAgg] = await Promise.all([
      Sale.aggregate([
        {
          $match: {
            status: 'completed',
            createdAt: { $gte: startOfToday, $lte: endOfToday },
          },
        },
        {
          $unwind: '$items',
        },
        {
          $group: {
            _id: '$_id',
            total: { $first: '$total' },
            paymentMethod: { $first: '$paymentMethod' },
            saleCost: {
              $sum: { $multiply: ['$items.qty', '$items.unitCost'] },
            },
          },
        },
        {
          $group: {
            _id: null,
            todaySalesTotal: { $sum: '$total' },
            todayBillsCount: { $sum: 1 },
            todayCostTotal: { $sum: '$saleCost' },
            cashTotal: {
              $sum: { $cond: [{ $eq: ['$paymentMethod', 'cash'] }, '$total', 0] },
            },
            cardTotal: {
              $sum: { $cond: [{ $eq: ['$paymentMethod', 'card'] }, '$total', 0] },
            },
            bkashTotal: {
              $sum: { $cond: [{ $eq: ['$paymentMethod', 'bkash'] }, '$total', 0] },
            },
            nagadTotal: {
              $sum: { $cond: [{ $eq: ['$paymentMethod', 'nagad'] }, '$total', 0] },
            },
          },
        },
      ]),

      // Top selling products today
      Sale.aggregate([
        {
          $match: {
            status: 'completed',
            createdAt: { $gte: startOfToday, $lte: endOfToday },
          },
        },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.product',
            productName: { $first: '$items.name' },
            sku: { $first: '$items.sku' },
            qtySold: { $sum: '$items.qty' },
            totalAmount: { $sum: '$items.subtotal' },
          },
        },
        { $sort: { qtySold: -1 } },
        { $limit: 5 },
      ]),

      // Inventory valuation & low/out-of-stock counts
      Product.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: null,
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
          },
        },
      ]),
    ]);

    const salesMetrics = todaySalesAgg[0] || {
      todaySalesTotal: 0,
      todayBillsCount: 0,
      todayCostTotal: 0,
      cashTotal: 0,
      cardTotal: 0,
      bkashTotal: 0,
      nagadTotal: 0,
    };

    const invMetrics = inventoryAgg[0] || {
      totalInventoryCostValue: 0,
      totalInventoryRetailValue: 0,
      outOfStockCount: 0,
      lowStockCount: 0,
    };

    const todaySalesTotal = Number((salesMetrics.todaySalesTotal || 0).toFixed(2));
    const todayCostTotal = Number((salesMetrics.todayCostTotal || 0).toFixed(2));
    const todayProfitTotal = Number((todaySalesTotal - todayCostTotal).toFixed(2));

    const topSellingProductsToday = topProductsTodayAgg.map((p) => ({
      productId: p._id.toString(),
      productName: p.productName,
      sku: p.sku,
      qtySold: Number(p.qtySold.toFixed(3)),
      totalAmount: Number(p.totalAmount.toFixed(2)),
    }));

    res.status(200).json({
      success: true,
      data: {
        todaySalesTotal,
        todayBillsCount: salesMetrics.todayBillsCount || 0,
        todayProfitTotal,
        totalInventoryCostValue: Number((invMetrics.totalInventoryCostValue || 0).toFixed(2)),
        totalInventoryRetailValue: Number((invMetrics.totalInventoryRetailValue || 0).toFixed(2)),
        lowStockCount: invMetrics.lowStockCount || 0,
        outOfStockCount: invMetrics.outOfStockCount || 0,
        paymentBreakdown: {
          cash: Number((salesMetrics.cashTotal || 0).toFixed(2)),
          card: Number((salesMetrics.cardTotal || 0).toFixed(2)),
          bkash: Number((salesMetrics.bkashTotal || 0).toFixed(2)),
          nagad: Number((salesMetrics.nagadTotal || 0).toFixed(2)),
        },
        topSellingProductsToday,
      },
    });
  } catch (error) {
    next(error);
  }
}

// 2. Profit & Loss Report with Timeline
export async function getProfitLossReport(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { startDate, endDate, salesman } = req.query;

    const matchFilter: any = {
      status: 'completed',
      ...getDateRange(startDate as string, endDate as string),
    };

    if (salesman && typeof salesman === 'string' && /^[0-9a-fA-F]{24}$/.test(salesman)) {
      matchFilter.salesman = new mongoose.Types.ObjectId(salesman);
    }

    // 1. Overall Summary
    const overallAgg = await Sale.aggregate([
      { $match: matchFilter },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$_id',
          total: { $first: '$total' },
          discount: { $first: '$discount' },
          itemsCount: { $sum: '$items.qty' },
          saleCost: {
            $sum: { $multiply: ['$items.qty', '$items.unitCost'] },
          },
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$total' },
          totalCost: { $sum: '$saleCost' },
          totalBillsCount: { $sum: 1 },
          itemsCount: { $sum: '$itemsCount' },
        },
      },
    ]);

    const summaryData = overallAgg[0] || {
      totalRevenue: 0,
      totalCost: 0,
      totalBillsCount: 0,
      itemsCount: 0,
    };

    const totalRevenue = Number(summaryData.totalRevenue.toFixed(2));
    const totalCost = Number(summaryData.totalCost.toFixed(2));
    const grossProfit = Number((totalRevenue - totalCost).toFixed(2));
    const profitMarginPercent =
      totalRevenue > 0 ? Number(((grossProfit / totalRevenue) * 100).toFixed(2)) : 0;

    // 2. Daily Timeline Breakdown
    const timelineAgg = await Sale.aggregate([
      { $match: matchFilter },
      { $unwind: '$items' },
      {
        $group: {
          _id: {
            saleId: '$_id',
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          },
          saleTotal: { $first: '$total' },
          saleCost: {
            $sum: { $multiply: ['$items.qty', '$items.unitCost'] },
          },
        },
      },
      {
        $group: {
          _id: '$_id.date',
          revenue: { $sum: '$saleTotal' },
          cost: { $sum: '$saleCost' },
          billsCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const timeline = timelineAgg.map((t) => {
      const rev = Number(t.revenue.toFixed(2));
      const c = Number(t.cost.toFixed(2));
      return {
        date: t._id,
        revenue: rev,
        cost: c,
        profit: Number((rev - c).toFixed(2)),
        billsCount: t.billsCount,
      };
    });

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalRevenue,
          totalCost,
          grossProfit,
          profitMarginPercent,
          totalBillsCount: summaryData.totalBillsCount,
          itemsCount: Number(summaryData.itemsCount.toFixed(3)),
        },
        timeline,
      },
    });
  } catch (error) {
    next(error);
  }
}

// 3. Best Sellers Report
export async function getBestSellersReport(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { startDate, endDate, limit: limitQuery } = req.query;
    const limit = Math.min(100, Math.max(1, parseInt(limitQuery as string) || 10));

    const matchFilter: any = {
      status: 'completed',
      ...getDateRange(startDate as string, endDate as string),
    };

    const bestSellers = await Sale.aggregate([
      { $match: matchFilter },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          sku: { $first: '$items.sku' },
          unit: { $first: '$items.unit' },
          totalQtySold: { $sum: '$items.qty' },
          totalRevenue: { $sum: '$items.subtotal' },
          totalCost: {
            $sum: { $multiply: ['$items.qty', '$items.unitCost'] },
          },
        },
      },
      {
        $project: {
          _id: 1,
          name: 1,
          sku: 1,
          unit: 1,
          totalQtySold: 1,
          totalRevenue: 1,
          totalCost: 1,
          profit: { $subtract: ['$totalRevenue', '$totalCost'] },
        },
      },
      { $sort: { totalQtySold: -1 } },
      { $limit: limit },
    ]);

    const items = bestSellers.map((b) => ({
      productId: b._id.toString(),
      name: b.name,
      sku: b.sku,
      unit: b.unit,
      totalQtySold: Number(b.totalQtySold.toFixed(3)),
      totalRevenue: Number(b.totalRevenue.toFixed(2)),
      totalCost: Number(b.totalCost.toFixed(2)),
      profit: Number(b.profit.toFixed(2)),
    }));

    res.status(200).json({
      success: true,
      data: items,
    });
  } catch (error) {
    next(error);
  }
}

// 4. Slow-Moving Products Report
export async function getSlowMovingReport(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const days = Math.max(1, parseInt(req.query.days as string) || 30);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    // 1. Get sales quantities for products sold in the last N days
    const recentSalesByProduct = await Sale.aggregate([
      {
        $match: {
          status: 'completed',
          createdAt: { $gte: cutoffDate },
        },
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          totalQtySold: { $sum: '$items.qty' },
          lastSoldDate: { $max: '$createdAt' },
        },
      },
    ]);

    const salesMap = new Map<string, { totalQtySold: number; lastSoldDate: Date }>();
    for (const item of recentSalesByProduct) {
      salesMap.set(item._id.toString(), {
        totalQtySold: item.totalQtySold,
        lastSoldDate: item.lastSoldDate,
      });
    }

    // 2. Find all active products with current sitting inventory (stock > 0)
    const activeProducts = await Product.find({
      isActive: true,
      stock: { $gt: 0 },
    }).select('name sku unit stock sellingPrice purchasePrice createdAt');

    const now = new Date();

    const slowMovingList = activeProducts.map((p) => {
      const salesInfo = salesMap.get(p._id.toString());
      const totalQtySold = salesInfo ? Number(salesInfo.totalQtySold.toFixed(3)) : 0;
      const lastSoldDate = salesInfo ? salesInfo.lastSoldDate : undefined;

      const dateToCompare = lastSoldDate || p.createdAt;
      const diffMs = Math.max(0, now.getTime() - new Date(dateToCompare).getTime());
      const daysWithoutSale = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      return {
        productId: p._id.toString(),
        name: p.name,
        sku: p.sku,
        unit: p.unit,
        stock: p.stock,
        sellingPrice: p.sellingPrice,
        purchasePrice: p.purchasePrice,
        totalQtySold,
        lastSoldDate: lastSoldDate ? lastSoldDate.toISOString() : undefined,
        daysWithoutSale,
      };
    });

    // Sort by lowest sales first, then highest sitting stock (greatest capital locked up)
    slowMovingList.sort((a, b) => {
      if (a.totalQtySold !== b.totalQtySold) {
        return a.totalQtySold - b.totalQtySold;
      }
      return b.stock - a.stock;
    });

    res.status(200).json({
      success: true,
      data: slowMovingList.slice(0, limit),
    });
  } catch (error) {
    next(error);
  }
}

