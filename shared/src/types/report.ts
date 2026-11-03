export interface DashboardSummary {
  todaySalesTotal: number;
  todayBillsCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  topSellingProductsToday: {
    productId: string;
    productName: string;
    qtySold: number;
    totalAmount: number;
  }[];
}

export interface ProfitReportSummary {
  totalRevenue: number;
  totalCost: number;
  grossProfit: number;
  profitMarginPercent: number;
  itemsCount: number;
}

export interface BestSellerItem {
  productId: string;
  name: string;
  sku: string;
  totalQtySold: number;
  totalRevenue: number;
}

