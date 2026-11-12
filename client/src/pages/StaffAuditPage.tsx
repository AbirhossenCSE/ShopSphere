import React, { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { SaleDto } from '@shopsphere/shared';
import { PrintReceiptModal } from '../components/PrintReceiptModal';
import {
  Users,
  ShoppingCart,
  Package,
  RotateCcw,
  DollarSign,
  Search,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Clock,
  Printer,
  ChevronDown,
  Filter,
  ArrowUpRight,
  TrendingDown,
  ShieldAlert,
  Percent,
  CheckCircle2,
  XCircle,
  X,
  Eye,
  FileText,
  Download,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { exportToCSV } from '../utils/exportCsv';

interface StaffSummaryItem {
  salesmanId: string;
  salesmanName: string;
  salesmanPhone: string;
  salesmanEmail: string;
  isActive: boolean;
  ordersCount: number;
  itemsSoldQty: number;
  grossSales: number;
  returnedOrdersCount: number;
  itemsReturnedQty: number;
  refundedTotal: number;
  netSales: number;
  orderReturnRate: number;
}

interface ProductBreakdownItem {
  productId: string;
  salesmanId: string;
  productName: string;
  sku: string;
  unit: string;
  categoryName: string;
  salesmanName: string;
  qtySold: number;
  qtyReturned: number;
  netQty: number;
  grossRevenue: number;
  refundedAmount: number;
  netRevenue: number;
  timesOrdered: number;
  returnRate: number;
}

interface ReturnDetailItem {
  _id: string;
  invoiceNo: string;
  productName: string;
  sku: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  reason: string;
  condition: string;
  restockedToInventory: boolean;
  customerPhone: string;
  originalSalesmanName: string;
  originalSalesmanId: string;
  handledByName: string;
  returnDate: string;
}

interface StaffAuditData {
  totals: {
    totalOrders: number;
    totalGrossSales: number;
    totalRefundedAmount: number;
    totalNetSales: number;
    totalReturnedOrders: number;
    totalProductsSoldQty: number;
    totalProductsReturnedQty: number;
    overallOrderReturnRate: number;
  };
  staffSummary: StaffSummaryItem[];
  productBreakdown: ProductBreakdownItem[];
  returnDetails: ReturnDetailItem[];
  salesmenList: { _id: string; name: string }[];
}

export const StaffAuditPage: React.FC = () => {
  const { toast } = useToast();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const salesmanFromUrl = searchParams.get('salesman') || 'all';

  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<StaffAuditData | null>(null);

  // Filters
  const [periodFilter, setPeriodFilter] = useState<'all' | 'today' | '7days' | 'month'>('all');
  const [selectedSalesman, setSelectedSalesman] = useState<string>(salesmanFromUrl);
  const [activeViewTab, setActiveViewTab] = useState<'products' | 'returns' | 'staff'>('products');

  // Sync selectedSalesman if URL search param changes
  useEffect(() => {
    const param = searchParams.get('salesman') || 'all';
    setSelectedSalesman(param);
  }, [searchParams]);

  const handleSalesmanChange = (newSalesmanId: string) => {
    setSelectedSalesman(newSalesmanId);
    const nextParams = new URLSearchParams(searchParams);
    if (newSalesmanId === 'all') {
      nextParams.delete('salesman');
    } else {
      nextParams.set('salesman', newSalesmanId);
    }
    setSearchParams(nextParams);
  };

  // Search queries for tables
  const [productSearch, setProductSearch] = useState<string>('');
  const [returnSearch, setReturnSearch] = useState<string>('');

  // Reprint Receipt State
  const [selectedReceiptSale, setSelectedReceiptSale] = useState<SaleDto | null>(null);

  // Helper: Format Currency
  const formatCurrency = (amount: number = 0) => {
    return `৳${Number(amount || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // Helper: Format Date
  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    return d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Helper: Get Date Range for API
  const getDateRange = (period: 'all' | 'today' | '7days' | 'month') => {
    const now = new Date();
    if (period === 'today') {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      return { startDate: start.toISOString(), endDate: end.toISOString() };
    }
    if (period === '7days') {
      const start = new Date(now);
      start.setDate(now.getDate() - 7);
      start.setHours(0, 0, 0, 0);
      return { startDate: start.toISOString(), endDate: now.toISOString() };
    }
    if (period === 'month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      return { startDate: start.toISOString(), endDate: now.toISOString() };
    }
    return {};
  };

  // Fetch Audit Data
  const fetchAuditData = async () => {
    try {
      setLoading(true);
      const params: any = {};
      const range = getDateRange(periodFilter);
      if (range.startDate) params.startDate = range.startDate;
      if (range.endDate) params.endDate = range.endDate;
      if (selectedSalesman !== 'all') params.salesman = selectedSalesman;

      const res = await api.get<{ success: boolean; data: StaffAuditData }>('/reports/staff-audit', {
        params,
      });
      setData(res.data.data);
    } catch (err: any) {
      console.error('Failed to load staff sales and return audit', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditData();
  }, [periodFilter, selectedSalesman]);

  // Fetch sale for receipt printing
  const handleOpenReceipt = async (invoiceNo: string) => {
    try {
      const res = await api.get<{ success: boolean; data: SaleDto }>(`/sales/invoice/${invoiceNo}`);
      setSelectedReceiptSale(res.data.data);
    } catch (err) {
      console.error('Failed to load invoice receipt', err);
    }
  };

  // Filtered Product Breakdown
  const filteredProducts = useMemo(() => {
    if (!data?.productBreakdown) return [];
    return data.productBreakdown.filter((p) => {
      if (!productSearch.trim()) return true;
      const q = productSearch.toLowerCase();
      return (
        p.productName.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.salesmanName.toLowerCase().includes(q)
      );
    });
  }, [data?.productBreakdown, productSearch]);

  // Filtered Return Details
  const filteredReturns = useMemo(() => {
    if (!data?.returnDetails) return [];
    return data.returnDetails.filter((r) => {
      if (!returnSearch.trim()) return true;
      const q = returnSearch.toLowerCase();
      return (
        r.invoiceNo.toLowerCase().includes(q) ||
        r.productName.toLowerCase().includes(q) ||
        r.sku.toLowerCase().includes(q) ||
        r.originalSalesmanName.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q) ||
        r.customerPhone.toLowerCase().includes(q)
      );
    });
  }, [data?.returnDetails, returnSearch]);

  const periodLabel =
    periodFilter === 'today'
      ? 'Today'
      : periodFilter === '7days'
      ? 'Last 7 Days'
      : periodFilter === 'month'
      ? 'This Month'
      : 'All Time';

  const totals = data?.totals || {
    totalOrders: 0,
    totalGrossSales: 0,
    totalRefundedAmount: 0,
    totalNetSales: 0,
    totalReturnedOrders: 0,
    totalProductsSoldQty: 0,
    totalProductsReturnedQty: 0,
    overallOrderReturnRate: 0,
  };

  const currentSalesmanObj = useMemo(() => {
    if (selectedSalesman === 'all') return null;
    return data?.salesmenList?.find((s) => s._id === selectedSalesman);
  }, [selectedSalesman, data?.salesmenList]);

  const handleExportCsv = () => {
    const periodSuffix = periodFilter;
    const salesmanName = currentSalesmanObj
      ? currentSalesmanObj.name.replace(/[^a-zA-Z0-9_-]/g, '_')
      : 'all_salesmen';

    if (activeViewTab === 'products') {
      if (!filteredProducts.length) {
        toast.error('No product sales breakdown records to export');
        return;
      }
      exportToCSV(
        `ShopSphere_Staff_Product_Sales_${salesmanName}_${periodSuffix}.csv`,
        [
          'Salesman Name',
          'Product Name',
          'SKU',
          'Category',
          'Qty Sold',
          'Qty Returned',
          'Net Qty',
          'Unit',
          'Gross Revenue (BDT)',
          'Refunded Amount (BDT)',
          'Net Revenue (BDT)',
          'Times Ordered',
          'Return Rate (%)',
        ],
        filteredProducts.map((p) => [
          p.salesmanName,
          p.productName,
          p.sku,
          p.categoryName || '-',
          p.qtySold,
          p.qtyReturned,
          p.netQty,
          p.unit,
          p.grossRevenue.toFixed(2),
          p.refundedAmount.toFixed(2),
          p.netRevenue.toFixed(2),
          p.timesOrdered,
          `${p.returnRate}%`,
        ])
      );
      toast.success('Staff Product Sales CSV downloaded successfully');
    } else if (activeViewTab === 'returns') {
      if (!filteredReturns.length) {
        toast.error('No return audit records to export');
        return;
      }
      exportToCSV(
        `ShopSphere_Staff_Return_Audit_${salesmanName}_${periodSuffix}.csv`,
        [
          'Invoice No',
          'Return Date',
          'Product Name',
          'SKU',
          'Unit',
          'Quantity',
          'Unit Price (BDT)',
          'Refund Total (BDT)',
          'Reason',
          'Condition',
          'Restocked to Inventory',
          'Customer Phone',
          'Original Salesman',
          'Handled By',
        ],
        filteredReturns.map((r) => [
          r.invoiceNo || '-',
          new Date(r.returnDate).toLocaleDateString(),
          r.productName,
          r.sku,
          r.unit,
          r.quantity,
          r.unitPrice.toFixed(2),
          r.totalAmount.toFixed(2),
          r.reason || '-',
          r.condition || '-',
          r.restockedToInventory ? 'Yes' : 'No',
          r.customerPhone || '-',
          r.originalSalesmanName,
          r.handledByName,
        ])
      );
      toast.success('Return Audit CSV downloaded successfully');
    } else {
      if (!data?.staffSummary?.length) {
        toast.error('No staff summary records to export');
        return;
      }
      exportToCSV(
        `ShopSphere_Staff_Accuracy_Comparison_${periodSuffix}.csv`,
        [
          'Salesman Name',
          'Phone',
          'Email',
          'Status',
          'Total Orders Handled',
          'Units Sold Qty',
          'Gross Sales (BDT)',
          'Returned Orders Count',
          'Units Returned Qty',
          'Refunded Total (BDT)',
          'Net Sales (BDT)',
          'Order Return Rate (%)',
        ],
        data.staffSummary.map((s) => [
          s.salesmanName,
          s.salesmanPhone || '-',
          s.salesmanEmail || '-',
          s.isActive ? 'Active' : 'Inactive',
          s.ordersCount,
          s.itemsSoldQty,
          s.grossSales.toFixed(2),
          s.returnedOrdersCount,
          s.itemsReturnedQty,
          s.refundedTotal.toFixed(2),
          s.netSales.toFixed(2),
          `${s.orderReturnRate}%`,
        ])
      );
      toast.success('Staff Accuracy & Comparison CSV downloaded successfully');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shadow-sm">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  Staff Sales & Return Audit
                </h1>
                {currentSalesmanObj && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    <span>{currentSalesmanObj.name}</span>
                    <button
                      onClick={() => handleSalesmanChange('all')}
                      className="hover:bg-emerald-200/50 rounded-full p-0.5 text-emerald-700"
                      title="Clear staff filter"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium">
                {currentSalesmanObj
                  ? `Showing sales, product volume, and customer returns for ${currentSalesmanObj.name}`
                  : 'Track which products each salesman sold and customer return rates from their orders'}
              </p>
            </div>
          </div>
        </div>

        {/* Filter Controls Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Salesman Filter Dropdown */}
          <div className="relative">
            <select
              value={selectedSalesman}
              onChange={(e) => handleSalesmanChange(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
            >
              <option value="all">All Salesmen ({data?.salesmenList?.length || 0})</option>
              {data?.salesmenList?.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {selectedSalesman !== 'all' && (
            <button
              onClick={() => handleSalesmanChange('all')}
              className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-1 border border-slate-200"
              title="View all salesmen"
            >
              <X className="w-3.5 h-3.5 text-slate-500" />
              <span>Show All</span>
            </button>
          )}

          {/* Timeframe Filter Pills */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl shadow-xs">
            {(
              [
                { id: 'all', label: 'All Time' },
                { id: 'today', label: 'Today' },
                { id: '7days', label: 'Last 7 Days' },
                { id: 'month', label: 'This Month' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setPeriodFilter(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  periodFilter === t.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Export CSV Action */}
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            title={t.common.exportCsvTooltip}
          >
            <Download className="w-4 h-4" />
            <span>{t.common.exportCsv}</span>
          </button>
        </div>
      </div>

      {/* Top 5 KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Card 1: Orders Handled */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Orders Handled
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-slate-900">{totals.totalOrders}</span>
            <span className="text-xs text-slate-400 font-medium">Bills</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Period: {periodLabel}</p>
        </div>

        {/* Card 2: Products Sold Qty */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Total Units Sold
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-emerald-600">
              {totals.totalProductsSoldQty}
            </span>
            <span className="text-xs text-slate-400 font-medium">Items</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Total volume dispatched</p>
        </div>

        {/* Card 3: Gross Staff Sales */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Gross Staff Sales
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-xl font-black text-slate-900">
              {formatCurrency(totals.totalGrossSales)}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Before returns deduction</p>
        </div>

        {/* Card 4: Customer Returns Value */}
        <div className="bg-white rounded-2xl p-4 border border-rose-200/80 shadow-sm bg-gradient-to-br from-rose-50/30 to-white">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-rose-800 uppercase tracking-wider">
              Returns & Refunds
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
              <RotateCcw className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-xl font-black text-rose-700">
              {formatCurrency(totals.totalRefundedAmount)}
            </span>
          </div>
          <p className="text-[11px] text-rose-600 font-semibold mt-1">
            {totals.totalReturnedOrders} returned orders ({totals.totalProductsReturnedQty} items)
          </p>
        </div>

        {/* Card 5: Order Return Rate */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Order Return Rate
            </span>
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              totals.overallOrderReturnRate > 8
                ? 'bg-rose-100 text-rose-700'
                : totals.overallOrderReturnRate > 3
                ? 'bg-amber-100 text-amber-700'
                : 'bg-emerald-100 text-emerald-700'
            }`}>
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className={`text-2xl font-black ${
              totals.overallOrderReturnRate > 8
                ? 'text-rose-600'
                : totals.overallOrderReturnRate > 3
                ? 'text-amber-600'
                : 'text-emerald-600'
            }`}>
              {totals.overallOrderReturnRate}%
            </span>
            <span className="text-[11px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
              {totals.overallOrderReturnRate <= 3 ? 'Low (Great)' : totals.overallOrderReturnRate <= 8 ? 'Normal' : 'High Alert'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Net Sales: <strong className="text-slate-800">{formatCurrency(totals.totalNetSales)}</strong>
          </p>
        </div>
      </div>

      {/* In-Page View Switcher Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveViewTab('products')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeViewTab === 'products'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Product Sales & Returns Breakdown</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ml-1 ${
            activeViewTab === 'products' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
          }`}>
            {data?.productBreakdown?.length || 0}
          </span>
        </button>

        <button
          onClick={() => setActiveViewTab('returns')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeViewTab === 'returns'
              ? 'bg-amber-600 text-white shadow-sm shadow-amber-600/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <RotateCcw className="w-4 h-4" />
          <span>Order Return Audit Logs</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ml-1 ${
            activeViewTab === 'returns' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
          }`}>
            {data?.returnDetails?.length || 0}
          </span>
        </button>

        <button
          onClick={() => setActiveViewTab('staff')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeViewTab === 'staff'
              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Staff Accuracy & Comparison</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ml-1 ${
            activeViewTab === 'staff' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
          }`}>
            {data?.staffSummary?.length || 0} Staff
          </span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 1: PRODUCT SALES & RETURNS BREAKDOWN TABLE                        */}
      {/* ========================================================================= */}
      {activeViewTab === 'products' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-3">
          {/* Table Header & Search */}
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">
                Product Sales Volume & Customer Return Tracking
              </h3>
              <p className="text-xs text-slate-400">
                Individual products sold by staff, returns received, and net retained revenue
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search product, SKU, salesman..."
                  className="w-full pl-9 pr-4 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title={t.common.exportCsvTooltip}
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t.common.exportCsv}</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-slate-500 text-sm">
              <div className="w-7 h-7 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Analyzing staff product sales and return history...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-xs">
              <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="font-bold text-slate-600">No product sales records found</p>
              <p className="text-slate-400 mt-1">Try changing the date filter or staff selection above.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50/80 border-b border-slate-200 font-bold uppercase tracking-wider text-slate-500 text-[11px]">
                  <tr>
                    <th className="px-5 py-3.5">Product & Category</th>
                    <th className="px-5 py-3.5">Sold By Salesman</th>
                    <th className="px-5 py-3.5">Sold Qty</th>
                    <th className="px-5 py-3.5">Gross Revenue</th>
                    <th className="px-5 py-3.5">Returned Qty</th>
                    <th className="px-5 py-3.5">Refund Value</th>
                    <th className="px-5 py-3.5">Net Units & Revenue</th>
                    <th className="px-5 py-3.5 text-right">Return Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((p, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                      {/* Product */}
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900 text-xs">{p.productName}</div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                          <span className="font-mono">{p.sku}</span>
                          <span>•</span>
                          <span className="text-slate-500">{p.categoryName}</span>
                        </div>
                      </td>

                      {/* Sold By Staff */}
                      <td className="px-5 py-3.5">
                        <span className="font-bold text-slate-800">{p.salesmanName}</span>
                        <div className="text-[10px] text-slate-400">
                          Ordered in {p.timesOrdered} receipt{p.timesOrdered !== 1 ? 's' : ''}
                        </div>
                      </td>

                      {/* Sold Qty */}
                      <td className="px-5 py-3.5 font-bold text-slate-800">
                        {p.qtySold} {p.unit}
                      </td>

                      {/* Gross Revenue */}
                      <td className="px-5 py-3.5 font-extrabold text-slate-900">
                        {formatCurrency(p.grossRevenue)}
                      </td>

                      {/* Returned Qty */}
                      <td className="px-5 py-3.5">
                        {p.qtyReturned > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] bg-rose-50 text-rose-700 border border-rose-200">
                            <RotateCcw className="w-2.5 h-2.5" />
                            {p.qtyReturned} {p.unit}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">0</span>
                        )}
                      </td>

                      {/* Refund Value */}
                      <td className="px-5 py-3.5">
                        {p.refundedAmount > 0 ? (
                          <span className="font-bold text-rose-600">
                            -{formatCurrency(p.refundedAmount)}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>

                      {/* Net Kept Units & Revenue */}
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-emerald-700 text-xs">
                          {formatCurrency(p.netRevenue)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {p.netQty} {p.unit} kept
                        </div>
                      </td>

                      {/* Return Rate % */}
                      <td className="px-5 py-3.5 text-right">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.returnRate === 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : p.returnRate <= 5
                            ? 'bg-blue-50 text-blue-700'
                            : p.returnRate <= 15
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {p.returnRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 2: ORDER RETURN AUDIT LOGS TABLE                                  */}
      {/* ========================================================================= */}
      {activeViewTab === 'returns' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-3">
          {/* Table Header & Search */}
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">
                Customer Return Logs from Staff Orders
              </h3>
              <p className="text-xs text-slate-400">
                Every customer return event linked to the salesman who handled the original sale
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={returnSearch}
                  onChange={(e) => setReturnSearch(e.target.value)}
                  placeholder="Search by invoice, product, salesman, reason..."
                  className="w-full pl-9 pr-4 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title={t.common.exportCsvTooltip}
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t.common.exportCsv}</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-slate-500 text-sm">
              <div className="w-7 h-7 border-3 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading customer return audit logs...
            </div>
          ) : filteredReturns.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-xs">
              <RotateCcw className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="font-bold text-slate-600">No returns found for staff orders</p>
              <p className="text-slate-400 mt-1">None of the orders in this period experienced any customer returns.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50/80 border-b border-slate-200 font-bold uppercase tracking-wider text-slate-500 text-[11px]">
                  <tr>
                    <th className="px-5 py-3.5">Invoice #</th>
                    <th className="px-5 py-3.5">Billed By Salesman</th>
                    <th className="px-5 py-3.5">Returned Product</th>
                    <th className="px-5 py-3.5">Qty Returned</th>
                    <th className="px-5 py-3.5">Refund Paid</th>
                    <th className="px-5 py-3.5">Reason & Condition</th>
                    <th className="px-5 py-3.5">Return Date</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredReturns.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Invoice */}
                      <td className="px-5 py-3.5 font-mono font-bold text-slate-800">
                        {r.invoiceNo}
                        {r.customerPhone && (
                          <div className="text-[10px] text-slate-400 font-normal">
                            {r.customerPhone}
                          </div>
                        )}
                      </td>

                      {/* Original Salesman */}
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900">{r.originalSalesmanName}</div>
                        <div className="text-[10px] text-slate-400">
                          Handled Return: {r.handledByName}
                        </div>
                      </td>

                      {/* Product */}
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-800">{r.productName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{r.sku}</div>
                      </td>

                      {/* Qty */}
                      <td className="px-5 py-3.5 font-bold text-slate-800">
                        {r.quantity} {r.unit}
                      </td>

                      {/* Refund Amount */}
                      <td className="px-5 py-3.5 font-extrabold text-rose-600">
                        {formatCurrency(r.totalAmount)}
                      </td>

                      {/* Reason & Condition */}
                      <td className="px-5 py-3.5 space-y-1">
                        <div className="font-medium text-slate-700">{r.reason}</div>
                        <div className="flex items-center gap-1.5 text-[10px]">
                          <span className={`px-1.5 py-0.2 rounded font-bold uppercase ${
                            r.condition === 'resellable'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}>
                            {r.condition}
                          </span>
                          <span>•</span>
                          <span className={r.restockedToInventory ? 'text-emerald-700' : 'text-slate-400'}>
                            {r.restockedToInventory ? 'Restocked' : 'Scrapped / Loss'}
                          </span>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="px-5 py-3.5 text-slate-500 text-[11px]">
                        {formatDateTime(r.returnDate)}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenReceipt(r.invoiceNo)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 font-bold rounded-lg text-[11px] transition-colors"
                        >
                          <Printer className="w-3 h-3" />
                          <span>Receipt</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 3: STAFF ACCURACY & PERFORMANCE COMPARISON TABLE                 */}
      {/* ========================================================================= */}
      {activeViewTab === 'staff' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-3">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">
                Staff Sales Accuracy & Return Ranking Comparison
              </h3>
              <p className="text-xs text-slate-400">
                Evaluation of each salesman's order volume, items sold, returns rate, and net retention
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="self-start sm:self-auto px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title={t.common.exportCsvTooltip}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.common.exportCsv}</span>
            </button>
          </div>

          {loading ? (
            <div className="py-16 text-center text-slate-500 text-sm">
              <div className="w-7 h-7 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Calculating staff comparison metrics...
            </div>
          ) : !data?.staffSummary || data.staffSummary.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-xs">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="font-bold text-slate-600">No staff members found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50/80 border-b border-slate-200 font-bold uppercase tracking-wider text-slate-500 text-[11px]">
                  <tr>
                    <th className="px-5 py-3.5">Salesman</th>
                    <th className="px-5 py-3.5">Orders Billed</th>
                    <th className="px-5 py-3.5">Products Sold</th>
                    <th className="px-5 py-3.5">Gross Revenue</th>
                    <th className="px-5 py-3.5">Return Orders</th>
                    <th className="px-5 py-3.5">Items Returned</th>
                    <th className="px-5 py-3.5">Total Refunded</th>
                    <th className="px-5 py-3.5">Net Kept Sales</th>
                    <th className="px-5 py-3.5 text-right">Order Return %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.staffSummary.map((s) => (
                    <tr key={s.salesmanId} className="hover:bg-slate-50/80 transition-colors">
                      {/* Salesman */}
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900 text-xs">{s.salesmanName}</div>
                        <div className="text-[10px] text-slate-400">{s.salesmanPhone}</div>
                      </td>

                      {/* Orders */}
                      <td className="px-5 py-3.5 font-bold text-slate-800">
                        {s.ordersCount} Bills
                      </td>

                      {/* Items Sold */}
                      <td className="px-5 py-3.5 font-semibold text-slate-700">
                        {s.itemsSoldQty} Units
                      </td>

                      {/* Gross Revenue */}
                      <td className="px-5 py-3.5 font-extrabold text-slate-900">
                        {formatCurrency(s.grossSales)}
                      </td>

                      {/* Return Orders */}
                      <td className="px-5 py-3.5">
                        {s.returnedOrdersCount > 0 ? (
                          <span className="font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 text-[10px]">
                            {s.returnedOrdersCount} Orders
                          </span>
                        ) : (
                          <span className="text-slate-400">0</span>
                        )}
                      </td>

                      {/* Items Returned */}
                      <td className="px-5 py-3.5">
                        {s.itemsReturnedQty > 0 ? (
                          <span className="font-semibold text-rose-600">
                            {s.itemsReturnedQty} Units
                          </span>
                        ) : (
                          <span className="text-slate-400">0</span>
                        )}
                      </td>

                      {/* Total Refunded */}
                      <td className="px-5 py-3.5">
                        {s.refundedTotal > 0 ? (
                          <span className="font-bold text-rose-600">
                            -{formatCurrency(s.refundedTotal)}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>

                      {/* Net Kept Sales */}
                      <td className="px-5 py-3.5 font-extrabold text-emerald-700 text-sm">
                        {formatCurrency(s.netSales)}
                      </td>

                      {/* Order Return Rate % */}
                      <td className="px-5 py-3.5 text-right">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          s.orderReturnRate === 0
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : s.orderReturnRate <= 5
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : s.orderReturnRate <= 10
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}>
                          {s.orderReturnRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Reprint Receipt Modal */}
      {selectedReceiptSale && (
        <PrintReceiptModal
          sale={selectedReceiptSale}
          onClose={() => setSelectedReceiptSale(null)}
          onNewSale={() => setSelectedReceiptSale(null)}
        />
      )}
    </div>
  );
};

