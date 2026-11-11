import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Sale } from '../models/sale.model';
import { Product } from '../models/product.model';
import { PurchaseOrder } from '../models/purchaseOrder.model';
import { StockMovement } from '../models/stockMovement.model';
import { ProductReturn } from '../models/productReturn.model';
import { User } from '../models/user.model';

// Helper to get start and end of a date
function getDateRange(startDate?: string, endDate?: string) {
  const filter: any = {};
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) {
      const start = new Date(startDate.includes('T') ? startDate : `${startDate}T00:00:00`);
      start.setHours(0, 0, 0, 0);
      filter.createdAt.$gte = start;
    }
    if (endDate) {
      const end = new Date(endDate.includes('T') ? endDate : `${endDate}T23:59:59.999`);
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
            status: { $in: ['completed', 'partially_returned'] },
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
            status: { $in: ['completed', 'partially_returned'] },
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
      status: { $in: ['completed', 'partially_returned'] },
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
      status: { $in: ['completed', 'partially_returned'] },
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
          status: { $in: ['completed', 'partially_returned'] },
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

// 5. Product-wise Sales, Cost & Gross Profit Breakdown
export async function getProductProfitsReport(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { startDate, endDate, q, categoryId } = req.query;

    const matchFilter: any = {
      status: { $in: ['completed', 'partially_returned'] },
      ...getDateRange(startDate as string, endDate as string),
    };

    const profitAgg = await Sale.aggregate([
      { $match: matchFilter },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          sku: { $first: '$items.sku' },
          unit: { $first: '$items.unit' },
          unitsSold: { $sum: '$items.qty' },
          totalRevenue: { $sum: '$items.subtotal' },
          totalCost: {
            $sum: { $multiply: ['$items.qty', '$items.unitCost'] },
          },
        },
      },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'prodDoc',
        },
      },
      { $unwind: { path: '$prodDoc', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'categories',
          localField: 'prodDoc.category',
          foreignField: '_id',
          as: 'categoryDoc',
        },
      },
      { $unwind: { path: '$categoryDoc', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          name: 1,
          sku: 1,
          unit: 1,
          categoryName: '$categoryDoc.name',
          categoryId: '$prodDoc.category',
          unitsSold: 1,
          sellingPrice: { $ifNull: ['$prodDoc.sellingPrice', 0] },
          purchaseCost: { $ifNull: ['$prodDoc.purchasePrice', 0] },
          totalRevenue: 1,
          totalCost: 1,
          grossProfit: { $subtract: ['$totalRevenue', '$totalCost'] },
        },
      },
      { $sort: { grossProfit: -1 } },
    ]);

    let items = profitAgg.map((it) => {
      const rev = Number(it.totalRevenue.toFixed(2));
      const cost = Number(it.totalCost.toFixed(2));
      const profit = Number((rev - cost).toFixed(2));
      const margin = rev > 0 ? Number(((profit / rev) * 100).toFixed(2)) : 0;
      return {
        productId: it._id ? it._id.toString() : '',
        name: it.name,
        sku: it.sku,
        unit: it.unit,
        categoryName: it.categoryName || 'Uncategorized',
        categoryId: it.categoryId ? it.categoryId.toString() : undefined,
        unitsSold: Number(it.unitsSold.toFixed(3)),
        sellingPrice: Number(it.sellingPrice.toFixed(2)),
        purchaseCost: Number(it.purchaseCost.toFixed(2)),
        totalRevenue: rev,
        totalCost: cost,
        grossProfit: profit,
        profitMarginPercent: margin,
      };
    });

    if (categoryId && typeof categoryId === 'string' && categoryId !== 'all') {
      items = items.filter((it) => it.categoryId === categoryId);
    }

    if (q && typeof q === 'string' && q.trim()) {
      const query = q.trim().toLowerCase();
      items = items.filter(
        (it) =>
          it.name.toLowerCase().includes(query) ||
          it.sku.toLowerCase().includes(query) ||
          it.categoryName.toLowerCase().includes(query)
      );
    }

    const totalRev = Number(items.reduce((s, it) => s + it.totalRevenue, 0).toFixed(2));
    const totalCost = Number(items.reduce((s, it) => s + it.totalCost, 0).toFixed(2));
    const grossProfit = Number((totalRev - totalCost).toFixed(2));
    const overallMargin = totalRev > 0 ? Number(((grossProfit / totalRev) * 100).toFixed(2)) : 0;
    const totalUnitsSold = Number(items.reduce((s, it) => s + it.unitsSold, 0).toFixed(3));

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalRevenue: totalRev,
          totalCost,
          grossProfit,
          overallMarginPercent: overallMargin,
          productsCount: items.length,
          totalUnitsSold,
        },
        items,
      },
    });
  } catch (error) {
    next(error);
  }
}

// 6. Purchases & Stock Additions Report (Restocks & New Products Valuation)
export async function getStockAdditionsReport(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { startDate, endDate } = req.query;
    const dateFilter = getDateRange(startDate as string, endDate as string);

    // Product Map to aggregate: "kon product kototuku add kora holo"
    const productMap = new Map<
      string,
      {
        productId: string;
        productName: string;
        sku: string;
        unit: string;
        categoryName: string;
        totalQtyAdded: number;
        restockQty: number;
        newProductInitialQty: number;
        manualAdjustmentQty: number;
        unitCost: number;
        totalCostAdded: number;
        currentStock: number;
        lastAddedDate?: string;
      }
    >();

    const getOrInitProduct = (
      prod: any,
      fallbackId: string,
      fallbackName: string,
      fallbackUnit: string = 'pcs'
    ) => {
      const pId = prod?._id ? prod._id.toString() : fallbackId;
      let p = productMap.get(pId);
      if (!p) {
        const catName =
          prod?.category && typeof prod.category === 'object'
            ? (prod.category as any).name
            : 'General';
        p = {
          productId: pId,
          productName: prod?.name || fallbackName,
          sku: prod?.sku || '',
          unit: prod?.unit || fallbackUnit,
          categoryName: catName,
          totalQtyAdded: 0,
          restockQty: 0,
          newProductInitialQty: 0,
          manualAdjustmentQty: 0,
          unitCost: prod?.purchasePrice || 0,
          totalCostAdded: 0,
          currentStock: prod?.stock ?? 0,
          lastAddedDate: undefined,
        };
        productMap.set(pId, p);
      }
      return p;
    };

    // 1. Fulfilled Purchase Orders in that date range
    const poFilter: any = {
      status: 'fulfilled',
    };
    if (dateFilter.createdAt) {
      poFilter.receivedAt = dateFilter.createdAt;
    }

    const purchaseOrders = await PurchaseOrder.find(poFilter)
      .populate('supplier', 'name phone')
      .populate('createdBy', 'name')
      .populate({
        path: 'items.product',
        select: 'name sku unit category stock purchasePrice',
        populate: { path: 'category', select: 'name' },
      })
      .sort({ receivedAt: -1, createdAt: -1 });

    const restockItems: any[] = [];
    let totalRestockCost = 0;
    let totalRestockUnits = 0;
    const fulfilledPoNumbers: string[] = [];

    for (const po of purchaseOrders) {
      fulfilledPoNumbers.push(po.poNumber);
      const supplierName =
        typeof po.supplier === 'object' && po.supplier
          ? (po.supplier as any).name
          : 'Vendor';
      const intakeDate = po.receivedAt
        ? po.receivedAt.toISOString()
        : po.updatedAt.toISOString();

      for (const it of po.items) {
        if (it.qtyReceived > 0) {
          const itemTotal = Number((it.qtyReceived * it.unitCost).toFixed(2));
          totalRestockCost += itemTotal;
          totalRestockUnits += it.qtyReceived;

          const prod = it.product as any;
          const sku = prod && typeof prod === 'object' && prod.sku ? prod.sku : '';
          const unit = prod && typeof prod === 'object' && prod.unit ? prod.unit : 'pcs';

          // Track in Product Map
          const p = getOrInitProduct(
            prod,
            prod?._id ? prod._id.toString() : it.product.toString(),
            it.productName,
            unit
          );
          if (it.unitCost > 0) p.unitCost = it.unitCost;
          p.restockQty += it.qtyReceived;
          p.totalQtyAdded += it.qtyReceived;
          p.totalCostAdded += itemTotal;
          if (!p.lastAddedDate || new Date(intakeDate) > new Date(p.lastAddedDate)) {
            p.lastAddedDate = intakeDate;
          }

          restockItems.push({
            _id: `${po._id}_${prod?._id || it.product}`,
            productId: prod?._id ? prod._id.toString() : it.product.toString(),
            productName: it.productName,
            sku,
            unit,
            qtyAdded: it.qtyReceived,
            unitCost: it.unitCost,
            totalCost: itemTotal,
            type: 'purchase_order',
            refId: po.poNumber,
            supplierName,
            date: intakeDate,
            user:
              typeof po.createdBy === 'object' && po.createdBy
                ? (po.createdBy as any).name
                : 'Owner',
          });
        }
      }
    }

    // 2. Direct Restocks (StockMovements where type is 'purchase' and refId not in fulfilled POs or NEW_PRODUCT)
    const directRestockFilter: any = {
      type: 'purchase',
      refId: { $nin: ['NEW_PRODUCT', ...fulfilledPoNumbers] },
      qtyChange: { $gt: 0 },
      ...dateFilter,
    };
    const directRestockMovements = await StockMovement.find(directRestockFilter)
      .populate({
        path: 'product',
        select: 'name sku unit category stock purchasePrice',
        populate: { path: 'category', select: 'name' },
      })
      .populate('user', 'name role')
      .sort({ createdAt: -1 });

    for (const m of directRestockMovements) {
      const prod = m.product as any;
      if (!prod) continue;
      const unitCost = prod.purchasePrice || 0;
      const totalCost = Number((m.qtyChange * unitCost).toFixed(2));
      totalRestockCost += totalCost;
      totalRestockUnits += m.qtyChange;

      const p = getOrInitProduct(prod, prod._id.toString(), prod.name, prod.unit);
      p.restockQty += m.qtyChange;
      p.totalQtyAdded += m.qtyChange;
      p.totalCostAdded += totalCost;
      const mDate = m.createdAt.toISOString();
      if (!p.lastAddedDate || new Date(mDate) > new Date(p.lastAddedDate)) {
        p.lastAddedDate = mDate;
      }

      restockItems.push({
        _id: m._id.toString(),
        productId: prod._id.toString(),
        productName: prod.name,
        sku: prod.sku,
        unit: prod.unit,
        qtyAdded: m.qtyChange,
        unitCost,
        totalCost,
        type: 'direct_restock',
        refId: m.refId || 'RESTOCK',
        supplierName: 'Direct Restock',
        date: mDate,
        user: typeof m.user === 'object' && m.user ? (m.user as any).name : 'Staff',
      });
    }

    // 3. Newly Registered Products in that date range
    const prodFilter: any = { ...dateFilter };
    const newProductsDocs = await Product.find(prodFilter)
      .populate('category', 'name')
      .sort({ createdAt: -1 });

    let newProductsInitialCost = 0;
    const newProducts = newProductsDocs.map((p) => {
      const initialCost = Number((p.stock * p.purchasePrice).toFixed(2));
      newProductsInitialCost += initialCost;

      // Track in Product Map if product had initial stock > 0
      if (p.stock > 0) {
        const prodEntry = getOrInitProduct(p, p._id.toString(), p.name, p.unit);
        prodEntry.newProductInitialQty += p.stock;
        prodEntry.totalQtyAdded += p.stock;
        prodEntry.totalCostAdded += initialCost;
        const pDate = p.createdAt.toISOString();
        if (!prodEntry.lastAddedDate || new Date(pDate) > new Date(prodEntry.lastAddedDate)) {
          prodEntry.lastAddedDate = pDate;
        }
      }

      return {
        _id: p._id.toString(),
        name: p.name,
        sku: p.sku,
        unit: p.unit,
        categoryName:
          typeof p.category === 'object' && p.category
            ? (p.category as any).name
            : 'General',
        initialStock: p.stock,
        purchasePrice: p.purchasePrice,
        sellingPrice: p.sellingPrice,
        totalInitialCost: initialCost,
        createdAt: p.createdAt.toISOString(),
      };
    });

    // 4. Manual Stock Adjustments (+ Add Stock) in that date range
    const manualAdjustmentFilter: any = {
      type: 'adjustment',
      qtyChange: { $gt: 0 },
      ...dateFilter,
    };
    const manualMovements = await StockMovement.find(manualAdjustmentFilter)
      .populate({
        path: 'product',
        select: 'name sku unit category stock purchasePrice',
        populate: { path: 'category', select: 'name' },
      })
      .populate('user', 'name role')
      .sort({ createdAt: -1 });

    let manualAdjustmentCost = 0;
    let manualAdjustmentUnits = 0;
    const manualAdjustments: any[] = [];

    for (const m of manualMovements) {
      const prod = m.product as any;
      if (!prod) continue;
      const unitCost = prod.purchasePrice || 0;
      const totalCost = Number((m.qtyChange * unitCost).toFixed(2));
      manualAdjustmentCost += totalCost;
      manualAdjustmentUnits += m.qtyChange;

      const p = getOrInitProduct(prod, prod._id.toString(), prod.name, prod.unit);
      p.manualAdjustmentQty += m.qtyChange;
      p.totalQtyAdded += m.qtyChange;
      p.totalCostAdded += totalCost;
      const mDate = m.createdAt.toISOString();
      if (!p.lastAddedDate || new Date(mDate) > new Date(p.lastAddedDate)) {
        p.lastAddedDate = mDate;
      }

      manualAdjustments.push({
        _id: m._id.toString(),
        productId: prod._id.toString(),
        productName: prod.name,
        sku: prod.sku,
        unit: prod.unit,
        qtyAdded: m.qtyChange,
        unitCost,
        totalCost,
        reason: m.reason || 'Manual positive stock adjustment',
        date: mDate,
        user: typeof m.user === 'object' && m.user ? (m.user as any).name : 'Staff',
      });
    }

    // Format & finalize product summaries
    const productSummaries = Array.from(productMap.values()).map((p) => ({
      ...p,
      totalQtyAdded: Number(p.totalQtyAdded.toFixed(3)),
      restockQty: Number(p.restockQty.toFixed(3)),
      newProductInitialQty: Number(p.newProductInitialQty.toFixed(3)),
      manualAdjustmentQty: Number(p.manualAdjustmentQty.toFixed(3)),
      unitCost: Number(p.unitCost.toFixed(2)),
      totalCostAdded: Number(p.totalCostAdded.toFixed(2)),
      currentStock: Number(p.currentStock.toFixed(3)),
    }));

    // Sort product summaries by totalQtyAdded descending
    productSummaries.sort((a, b) => b.totalQtyAdded - a.totalQtyAdded);

    totalRestockCost = Number(totalRestockCost.toFixed(2));
    totalRestockUnits = Number(totalRestockUnits.toFixed(3));
    newProductsInitialCost = Number(newProductsInitialCost.toFixed(2));
    manualAdjustmentCost = Number(manualAdjustmentCost.toFixed(2));
    manualAdjustmentUnits = Number(manualAdjustmentUnits.toFixed(3));
    const grandTotalProcurementCost = Number(
      (totalRestockCost + newProductsInitialCost + manualAdjustmentCost).toFixed(2)
    );
    const totalUnitsAdded = Number(
      (totalRestockUnits + newProducts.reduce((acc, cur) => acc + cur.initialStock, 0) + manualAdjustmentUnits).toFixed(3)
    );
    const uniqueProductsCount = productSummaries.length;

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalRestockCost,
          totalRestockUnits,
          newProductsInitialCost,
          newProductsCount: newProducts.length,
          manualAdjustmentCost,
          manualAdjustmentUnits,
          grandTotalProcurementCost,
          totalUnitsAdded,
          uniqueProductsCount,
        },
        productSummaries,
        restockItems,
        newProducts,
        manualAdjustments,
      },
    });
  } catch (error) {
    next(error);
  }
}

// 7. Damages, Waste & Stock Loss Report
export async function getDamagesReport(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { startDate, endDate, q } = req.query;
    const dateFilter = getDateRange(startDate as string, endDate as string);

    // Stock movements where type is 'adjustment' and qtyChange < 0 (deduction/loss)
    const movementFilter: any = {
      type: 'adjustment',
      qtyChange: { $lt: 0 },
      ...dateFilter,
    };

    const movements = await StockMovement.find(movementFilter)
      .populate('product', 'name sku unit purchasePrice sellingPrice')
      .populate('user', 'name role')
      .sort({ createdAt: -1 });

    let totalLossAmount = 0;
    let totalDamagedUnits = 0;

    let items = movements
      .map((m) => {
        const prod = m.product as any;
        if (!prod) return null;
        const qtyLost = Math.abs(m.qtyChange);
        const unitCost = prod.purchasePrice || 0;
        const totalLoss = Number((qtyLost * unitCost).toFixed(2));

        totalLossAmount += totalLoss;
        totalDamagedUnits += qtyLost;

        return {
          _id: m._id.toString(),
          productId: prod._id.toString(),
          productName: prod.name,
          sku: prod.sku,
          unit: prod.unit,
          qtyLost,
          unitCost,
          totalLoss,
          reason: m.reason || 'Damage/Loss',
          date: m.createdAt.toISOString(),
          userName: typeof m.user === 'object' && m.user ? (m.user as any).name : 'Staff',
        };
      })
      .filter(Boolean) as any[];

    if (q && typeof q === 'string' && q.trim()) {
      const query = q.trim().toLowerCase();
      items = items.filter(
        (it) =>
          it.productName.toLowerCase().includes(query) ||
          it.sku.toLowerCase().includes(query) ||
          it.reason.toLowerCase().includes(query)
      );
    }

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalLossAmount: Number(totalLossAmount.toFixed(2)),
          totalDamagedUnits: Number(totalDamagedUnits.toFixed(3)),
          totalIncidents: items.length,
        },
        items,
      },
    });
  } catch (error) {
    next(error);
  }
}

// 8. Overall High-Level Financial Health & Business Overview
export async function getFinancialOverviewReport(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { startDate, endDate } = req.query;
    const dateFilter = getDateRange(startDate as string, endDate as string);

    const [salesAgg, inventoryAgg, damageAgg, returnsAgg, restockAgg] = await Promise.all([
      // Sales & Cost of Goods Sold
      Sale.aggregate([
        { $match: { status: { $in: ['completed', 'partially_returned'] }, ...dateFilter } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$_id',
            total: { $first: '$total' },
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
          },
        },
      ]),

      // Current Inventory Valuation
      Product.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: null,
            inventoryCost: { $sum: { $multiply: ['$stock', '$purchasePrice'] } },
            inventoryRetail: { $sum: { $multiply: ['$stock', '$sellingPrice'] } },
          },
        },
      ]),

      // Damaged goods financial loss
      StockMovement.aggregate([
        {
          $match: {
            type: 'adjustment',
            qtyChange: { $lt: 0 },
            ...dateFilter,
          },
        },
        {
          $lookup: {
            from: 'products',
            localField: 'product',
            foreignField: '_id',
            as: 'p',
          },
        },
        { $unwind: '$p' },
        {
          $group: {
            _id: null,
            totalLoss: {
              $sum: {
                $multiply: [{ $abs: '$qtyChange' }, { $ifNull: ['$p.purchasePrice', 0] }],
              },
            },
          },
        },
      ]),

      // Customer Returns & Supplier Returns
      ProductReturn.aggregate([
        { $match: { ...dateFilter } },
        {
          $group: {
            _id: '$returnType',
            totalAmount: { $sum: '$totalAmount' },
            totalQty: { $sum: '$quantity' },
          },
        },
      ]),

      // Restock purchase orders total spend
      PurchaseOrder.aggregate([
        {
          $match: {
            status: 'fulfilled',
            ...(dateFilter.createdAt ? { receivedAt: dateFilter.createdAt } : {}),
          },
        },
        {
          $group: {
            _id: null,
            totalSpend: { $sum: '$totalCost' },
          },
        },
      ]),
    ]);

    const salesData = salesAgg[0] || { totalRevenue: 0, totalCost: 0 };
    const invData = inventoryAgg[0] || { inventoryCost: 0, inventoryRetail: 0 };
    const damageLoss = damageAgg[0]?.totalLoss || 0;
    const restockSpend = restockAgg[0]?.totalSpend || 0;

    let customerReturnsRefunded = 0;
    let supplierReturnsCredit = 0;
    for (const r of returnsAgg) {
      if (r._id === 'customer_return') {
        customerReturnsRefunded = r.totalAmount || 0;
      } else if (r._id === 'supplier_return') {
        supplierReturnsCredit = r.totalAmount || 0;
      }
    }

    const totalRevenue = Number(salesData.totalRevenue.toFixed(2));
    const totalCostOfGoodsSold = Number(salesData.totalCost.toFixed(2));
    const netGrossProfit = Number((totalRevenue - totalCostOfGoodsSold).toFixed(2));
    const overallProfitMargin =
      totalRevenue > 0 ? Number(((netGrossProfit / totalRevenue) * 100).toFixed(2)) : 0;

    res.status(200).json({
      success: true,
      data: {
        totalSalesRevenue: totalRevenue,
        totalCostOfGoodsSold,
        netGrossProfit,
        overallProfitMargin,
        totalRestockProcurement: Number(restockSpend.toFixed(2)),
        newProductInvestment: 0,
        totalDamageLoss: Number(damageLoss.toFixed(2)),
        totalCustomerReturnsRefunded: Number(customerReturnsRefunded.toFixed(2)),
        totalSupplierReturnsCredit: Number(supplierReturnsCredit.toFixed(2)),
        currentInventoryCostValuation: Number(invData.inventoryCost.toFixed(2)),
        currentInventoryRetailValuation: Number(invData.inventoryRetail.toFixed(2)),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getStaffSalesReturnAudit(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { startDate, endDate, salesman } = req.query;

    const dateFilter = getDateRange(startDate as string, endDate as string);
    const saleMatchFilter: any = {
      status: { $in: ['completed', 'partially_returned', 'voided'] },
      ...dateFilter,
    };

    if (salesman && typeof salesman === 'string' && /^[0-9a-fA-F]{24}$/.test(salesman)) {
      saleMatchFilter.salesman = new mongoose.Types.ObjectId(salesman);
    }

    // 1. Fetch all salesmen for reference
    const salesmen = await User.find({ role: 'salesman' }).select('name phone email isActive');

    // 2. Staff-level Overview Aggregation (Orders count, items sold, gross sales, return orders, refunded total)
    const staffAgg = await Sale.aggregate([
      { $match: saleMatchFilter },
      {
        $group: {
          _id: '$salesman',
          ordersCount: { $sum: 1 },
          grossSales: { $sum: '$total' },
          refundedTotal: { $sum: { $ifNull: ['$refundedAmount', 0] } },
          returnedOrdersCount: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $gt: ['$refundedAmount', 0] },
                    { $in: ['$status', ['partially_returned', 'voided']] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          itemsSoldQty: {
            $sum: {
              $reduce: {
                input: '$items',
                initialValue: 0,
                in: { $add: ['$$value', '$$this.qty'] },
              },
            },
          },
          itemsReturnedQty: {
            $sum: {
              $reduce: {
                input: '$items',
                initialValue: 0,
                in: { $add: ['$$value', { $ifNull: ['$$this.returnedQty', 0] }] },
              },
            },
          },
        },
      },
    ]);

    const staffMap = new Map<string, any>();
    staffAgg.forEach((item) => {
      if (item._id) {
        staffMap.set(item._id.toString(), item);
      }
    });

    const staffSummary = salesmen.map((s: any) => {
      const agg = staffMap.get(s._id.toString());
      const ordersCount = agg ? agg.ordersCount : 0;
      const grossSales = agg ? Number(agg.grossSales.toFixed(2)) : 0;
      const refundedTotal = agg ? Number(agg.refundedTotal.toFixed(2)) : 0;
      const returnedOrdersCount = agg ? agg.returnedOrdersCount : 0;
      const itemsSoldQty = agg ? Number(agg.itemsSoldQty.toFixed(3)) : 0;
      const itemsReturnedQty = agg ? Number(agg.itemsReturnedQty.toFixed(3)) : 0;
      const netSales = Number((grossSales - refundedTotal).toFixed(2));
      const orderReturnRate = ordersCount > 0 ? Number(((returnedOrdersCount / ordersCount) * 100).toFixed(1)) : 0;

      return {
        salesmanId: s._id.toString(),
        salesmanName: s.name,
        salesmanPhone: s.phone,
        salesmanEmail: s.email,
        isActive: s.isActive,
        ordersCount,
        itemsSoldQty,
        grossSales,
        returnedOrdersCount,
        itemsReturnedQty,
        refundedTotal,
        netSales,
        orderReturnRate,
      };
    });

    // 3. Product-wise Sales & Returns Breakdown (What products each staff sold, and what got returned)
    const productSalesAgg = await Sale.aggregate([
      { $match: saleMatchFilter },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'p',
        },
      },
      { $unwind: { path: '$p', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'categories',
          localField: 'p.category',
          foreignField: '_id',
          as: 'cat',
        },
      },
      { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'users',
          localField: 'salesman',
          foreignField: '_id',
          as: 'staff',
        },
      },
      { $unwind: { path: '$staff', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: {
            productId: '$items.product',
            salesmanId: '$salesman',
          },
          productName: { $first: '$items.name' },
          sku: { $first: '$items.sku' },
          unit: { $first: '$items.unit' },
          categoryName: { $first: '$cat.name' },
          salesmanName: { $first: '$staff.name' },
          salesmanId: { $first: '$salesman' },
          qtySold: { $sum: '$items.qty' },
          qtyReturned: { $sum: { $ifNull: ['$items.returnedQty', 0] } },
          grossRevenue: { $sum: { $multiply: ['$items.qty', '$items.unitPrice'] } },
          refundedAmount: {
            $sum: {
              $multiply: [
                { $ifNull: ['$items.returnedQty', 0] },
                '$items.unitPrice',
              ],
            },
          },
          timesOrdered: { $sum: 1 },
        },
      },
      { $sort: { qtySold: -1 } },
    ]);

    const productBreakdown = productSalesAgg.map((item) => {
      const qtySold = Number(item.qtySold.toFixed(3));
      const qtyReturned = Number(item.qtyReturned.toFixed(3));
      const netQty = Number(Math.max(0, qtySold - qtyReturned).toFixed(3));
      const grossRevenue = Number(item.grossRevenue.toFixed(2));
      const refundedAmount = Number(item.refundedAmount.toFixed(2));
      const netRevenue = Number((grossRevenue - refundedAmount).toFixed(2));
      const returnRate = qtySold > 0 ? Number(((qtyReturned / qtySold) * 100).toFixed(1)) : 0;

      return {
        productId: item._id.productId ? item._id.productId.toString() : '',
        salesmanId: item.salesmanId ? item.salesmanId.toString() : '',
        productName: item.productName || 'Unknown Product',
        sku: item.sku || '',
        unit: item.unit || 'pcs',
        categoryName: item.categoryName || 'General',
        salesmanName: item.salesmanName || 'Staff Cashier',
        qtySold,
        qtyReturned,
        netQty,
        grossRevenue,
        refundedAmount,
        netRevenue,
        timesOrdered: item.timesOrdered,
        returnRate,
      };
    });

    // 4. Return Logs from Staff Orders (Lookup Customer Returns & matching sales)
    const returnLogsMatch: any = {
      returnType: 'customer_return',
      ...dateFilter,
    };

    const returnLogs = await ProductReturn.find(returnLogsMatch)
      .populate('handledBy', 'name role')
      .sort({ createdAt: -1 })
      .limit(100);

    // Filter return logs by salesman if salesman parameter is passed
    const invoiceNos = returnLogs.map((r) => r.invoiceNo).filter(Boolean);
    const matchedSales = await Sale.find({ invoiceNo: { $in: invoiceNos } })
      .select('invoiceNo salesman customerPhone')
      .populate('salesman', 'name');

    const saleByInvoice = new Map<string, any>();
    matchedSales.forEach((s) => {
      saleByInvoice.set(s.invoiceNo, s);
    });

    let returnDetails = returnLogs.map((r) => {
      const originalSale = r.invoiceNo ? saleByInvoice.get(r.invoiceNo) : null;
      const originalSalesmanName =
        originalSale && originalSale.salesman ? (originalSale.salesman as any).name : 'Unknown';
      const originalSalesmanId =
        originalSale && originalSale.salesman ? (originalSale.salesman as any)._id.toString() : '';

      return {
        _id: r._id.toString(),
        invoiceNo: r.invoiceNo || 'N/A',
        productName: r.productName,
        sku: r.sku,
        unit: r.unit,
        quantity: r.quantity,
        unitPrice: r.unitPrice,
        totalAmount: r.totalAmount,
        reason: r.reason,
        condition: r.condition || 'resellable',
        restockedToInventory: r.restockedToInventory,
        customerPhone: r.customerPhone || originalSale?.customerPhone || '',
        originalSalesmanName,
        originalSalesmanId,
        handledByName: (r.handledBy as any)?.name || 'Admin',
        returnDate: r.createdAt.toISOString(),
      };
    });

    if (salesman && typeof salesman === 'string') {
      returnDetails = returnDetails.filter((r) => r.originalSalesmanId === salesman);
    }

    // 5. Grand Totals Summary
    const totalOrders = staffSummary.reduce((acc: number, s: any) => acc + s.ordersCount, 0);
    const totalGrossSales = Number(staffSummary.reduce((acc: number, s: any) => acc + s.grossSales, 0).toFixed(2));
    const totalRefundedAmount = Number(staffSummary.reduce((acc: number, s: any) => acc + s.refundedTotal, 0).toFixed(2));
    const totalNetSales = Number((totalGrossSales - totalRefundedAmount).toFixed(2));
    const totalReturnedOrders = staffSummary.reduce((acc: number, s: any) => acc + s.returnedOrdersCount, 0);
    const totalProductsSoldQty = Number(staffSummary.reduce((acc: number, s: any) => acc + s.itemsSoldQty, 0).toFixed(3));
    const totalProductsReturnedQty = Number(staffSummary.reduce((acc: number, s: any) => acc + s.itemsReturnedQty, 0).toFixed(3));
    const overallOrderReturnRate = totalOrders > 0 ? Number(((totalReturnedOrders / totalOrders) * 100).toFixed(1)) : 0;

    res.status(200).json({
      success: true,
      data: {
        totals: {
          totalOrders,
          totalGrossSales,
          totalRefundedAmount,
          totalNetSales,
          totalReturnedOrders,
          totalProductsSoldQty,
          totalProductsReturnedQty,
          overallOrderReturnRate,
        },
        staffSummary,
        productBreakdown,
        returnDetails,
        salesmenList: salesmen.map((s: any) => ({ _id: s._id.toString(), name: s.name })),
      },
    });
  } catch (error) {
    next(error);
  }
}


