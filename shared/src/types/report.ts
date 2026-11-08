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
