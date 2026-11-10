export interface DashboardSummary {
  todaySalesTotal: number;
  todayBillsCount: number;
  todayProfitTotal: number;
  totalInventoryCostValue: number;
  totalInventoryRetailValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  paymentBreakdown: {
    cash: number;
    card: number;
    bkash: number;
    nagad: number;
  };
  topSellingProductsToday: {
    productId: string;
    productName: string;
    sku: string;
    qtySold: number;
    totalAmount: number;
  }[];
}

export interface ProfitReportSummary {
  totalRevenue: number;
  totalCost: number;
  grossProfit: number;
  profitMarginPercent: number;
  totalBillsCount: number;
  itemsCount: number;
}

export interface DailyProfitTimelineItem {
  date: string; // YYYY-MM-DD
  revenue: number;
  cost: number;
  profit: number;
  billsCount: number;
}

export interface ProfitLossReportData {
  summary: ProfitReportSummary;
  timeline: DailyProfitTimelineItem[];
}

export interface BestSellerItem {
  productId: string;
  name: string;
  sku: string;
  unit: string;
  totalQtySold: number;
  totalRevenue: number;
  totalCost: number;
  profit: number;
}

export interface SlowMovingItem {
  productId: string;
  name: string;
  sku: string;
  unit: string;
  stock: number;
  sellingPrice: number;
  purchasePrice?: number;
  totalQtySold: number;
  lastSoldDate?: string;
  daysWithoutSale: number;
}

// 5. Per-Product Profit Report Item
export interface ProductProfitReportItem {
  productId: string;
  name: string;
  sku: string;
  unit: string;
  categoryName?: string;
  categoryId?: string;
  unitsSold: number;
  sellingPrice: number;
  purchaseCost: number;
  totalRevenue: number;
  totalCost: number;
  grossProfit: number;
  profitMarginPercent: number;
}

export interface ProductProfitsReportData {
  summary: {
    totalRevenue: number;
    totalCost: number;
    grossProfit: number;
    overallMarginPercent: number;
    productsCount: number;
    totalUnitsSold: number;
  };
  items: ProductProfitReportItem[];
}

// 6. Stock In & Purchases Report
export interface ProductStockAdditionSummary {
  productId: string;
  productName: string;
  sku: string;
  unit: string;
  categoryName?: string;
  totalQtyAdded: number;
  restockQty: number;
  newProductInitialQty: number;
  manualAdjustmentQty: number;
  unitCost: number;
  totalCostAdded: number;
  currentStock: number;
  lastAddedDate?: string;
}

export interface ManualStockAdditionItem {
  _id: string;
  productId: string;
  productName: string;
  sku: string;
  unit: string;
  qtyAdded: number;
  unitCost: number;
  totalCost: number;
  reason?: string;
  date: string;
  user?: string;
}

export interface StockAdditionItem {
  _id: string;
  productId: string;
  productName: string;
  sku: string;
  unit: string;
  qtyAdded: number;
  unitCost: number;
  totalCost: number;
  type: 'purchase_order' | 'direct_restock' | 'new_product_initial' | 'manual_adjustment';
  refId?: string;
  supplierName?: string;
  date: string;
  user?: string;
}

export interface NewProductProcurementItem {
  _id: string;
  name: string;
  sku: string;
  unit: string;
  categoryName?: string;
  initialStock: number;
  purchasePrice: number;
  sellingPrice: number;
  totalInitialCost: number;
  createdAt: string;
}

export interface StockAdditionsReportData {
  summary: {
    totalRestockCost: number;
    totalRestockUnits: number;
    newProductsInitialCost: number;
    newProductsCount: number;
    manualAdjustmentCost: number;
    manualAdjustmentUnits: number;
    grandTotalProcurementCost: number;
    totalUnitsAdded: number;
    uniqueProductsCount: number;
  };
  productSummaries: ProductStockAdditionSummary[];
  restockItems: StockAdditionItem[];
  newProducts: NewProductProcurementItem[];
  manualAdjustments: ManualStockAdditionItem[];
}

// 7. Damages & Losses Report
export interface DamageLossItem {
  _id: string;
  productId: string;
  productName: string;
  sku: string;
  unit: string;
  qtyLost: number;
  unitCost: number;
  totalLoss: number;
  reason: string;
  date: string;
  userName?: string;
}

export interface DamageLossReportData {
  summary: {
    totalLossAmount: number;
    totalDamagedUnits: number;
    totalIncidents: number;
  };
  items: DamageLossItem[];
}

// 8. Overall Business Financial Health Summary
export interface FinancialOverviewReportData {
  totalSalesRevenue: number;
  totalCostOfGoodsSold: number;
  netGrossProfit: number;
  overallProfitMargin: number;
  totalRestockProcurement: number;
  newProductInvestment: number;
  totalDamageLoss: number;
  totalCustomerReturnsRefunded: number;
  totalSupplierReturnsCredit: number;
  currentInventoryCostValuation: number;
  currentInventoryRetailValuation: number;
}

