import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  DashboardSummary,
  ProfitReportSummary,
  DailyProfitTimelineItem,
  BestSellerItem,
  SlowMovingItem,
  AuditLogDto,
  SaleDto,
} from '@shopsphere/shared';
import { PrintReceiptModal } from '../components/PrintReceiptModal';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  DollarSign,
  ShoppingCart,
  Boxes,
  AlertTriangle,
  CreditCard,
  ShieldCheck,
  RefreshCw,
  Calendar,
  ArrowUpRight,
  Clock,
  Award,
  Printer,
  Receipt,
  Truck,
  BarChart3,
  ChevronRight,
  Plus,
  Store,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user, isOwner } = useAuth();

  // Core Data States
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState<boolean>(true);

  // Profit & Loss Report States
  const [profitSummary, setProfitSummary] = useState<ProfitReportSummary | null>(null);
  const [timeline, setTimeline] = useState<DailyProfitTimelineItem[]>([]);
  const [loadingProfit, setLoadingProfit] = useState<boolean>(true);

  // Best Sellers & Slow Moving States
  const [bestSellers, setBestSellers] = useState<BestSellerItem[]>([]);
  const [slowMoving, setSlowMoving] = useState<SlowMovingItem[]>([]);
  const [loadingProductsReport, setLoadingProductsReport] = useState<boolean>(true);

  // Recent Sales & Reprint State
  const [recentSales, setRecentSales] = useState<SaleDto[]>([]);
  const [loadingRecentSales, setLoadingRecentSales] = useState<boolean>(false);
  const [selectedReceiptSale, setSelectedReceiptSale] = useState<SaleDto | null>(null);

  // Salesman Activity State (for !isOwner)
  const [salesmanTodaySales, setSalesmanTodaySales] = useState<SaleDto[]>([]);
  const [loadingSalesmanStats, setLoadingSalesmanStats] = useState<boolean>(false);

  // Audit Logs States
  const [auditLogs, setAuditLogs] = useState<AuditLogDto[]>([]);
  const [auditTotal, setAuditTotal] = useState<number>(0);
  const [auditFilterAction, setAuditFilterAction] = useState<string>('all');
  const [loadingAudit, setLoadingAudit] = useState<boolean>(false);

  // Active Tab for Bottom Section: 'trends' | 'bestsellers' | 'slowmoving' | 'receipts' | 'audit'
  const [activeTab, setActiveTab] = useState<'trends' | 'bestsellers' | 'slowmoving' | 'receipts' | 'audit'>('trends');

  // Date Range filter for Analytics: 'today' | '7days' | '30days' | 'all'
  const [dateFilter, setDateFilter] = useState<'today' | '7days' | '30days' | 'all'>('30days');

  // Helper to build date parameters based on current dateFilter
  const getDateParams = () => {
    const params: any = {};
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    if (dateFilter === 'today') {
      params.startDate = todayStr;
      params.endDate = todayStr;
    } else if (dateFilter === '7days') {
      const start = new Date();
      start.setDate(now.getDate() - 7);
      params.startDate = start.toISOString().split('T')[0];
      params.endDate = todayStr;
    } else if (dateFilter === '30days') {
      const start = new Date();
      start.setDate(now.getDate() - 30);
      params.startDate = start.toISOString().split('T')[0];
      params.endDate = todayStr;
    }
    return params;
  };

  // Fetch Dashboard Summary (Always live today metrics & current inventory)
  const fetchDashboardSummary = async () => {
    try {
      setLoadingDashboard(true);
      const res = await api.get('/reports/dashboard-summary');
      setDashboard(res.data.data);
    } catch (err) {
      console.error('Failed to load dashboard summary', err);
    } finally {
      setLoadingDashboard(false);
    }
  };

  // Fetch Profit & Loss Report with date filtering
  const fetchProfitReport = async () => {
    try {
      setLoadingProfit(true);
      const params = getDateParams();
      const res = await api.get('/reports/profit-loss', { params });
      setProfitSummary(res.data.data.summary);
      setTimeline(res.data.data.timeline || []);
    } catch (err) {
      console.error('Failed to load profit report', err);
    } finally {
      setLoadingProfit(false);
    }
  };

  // Fetch Best Sellers & Slow Moving with active date filter
  const fetchProductsAnalytics = async () => {
    try {
      setLoadingProductsReport(true);
      const dateParams = getDateParams();
      const [bestRes, slowRes] = await Promise.all([
        api.get('/reports/best-sellers', { params: { ...dateParams, limit: 10 } }),
        api.get('/reports/slow-moving', { params: { days: 30, limit: 10 } }),
      ]);
      setBestSellers(bestRes.data.data || []);
      setSlowMoving(slowRes.data.data || []);
    } catch (err) {
      console.error('Failed to load products analytics', err);
    } finally {
      setLoadingProductsReport(false);
    }
  };

  // Fetch Recent Sales for Quick Invoicing review
  const fetchRecentSales = async () => {
    try {
      setLoadingRecentSales(true);
      const res = await api.get('/sales', { params: { limit: 15, status: 'completed' } });
      setRecentSales(res.data.data.items || []);
    } catch (err) {
      console.error('Failed to load recent sales', err);
    } finally {
      setLoadingRecentSales(false);
    }
  };

  // Fetch Salesman's today sales (if staff user)
  const fetchSalesmanData = async () => {
    try {
      setLoadingSalesmanStats(true);
      const todayStr = new Date().toISOString().split('T')[0];
      const res = await api.get('/sales', {
        params: {
          startDate: todayStr,
          endDate: todayStr,
          limit: 10,
        },
      });
      setSalesmanTodaySales(res.data.data.items || []);
    } catch (err) {
      console.error('Failed to load salesman data', err);
    } finally {
      setLoadingSalesmanStats(false);
    }
  };

  // Fetch Audit Logs
  const fetchAuditLogs = async () => {
    try {
      setLoadingAudit(true);
      const params: any = { limit: 15 };
      if (auditFilterAction !== 'all') {
        params.action = auditFilterAction;
      }
      const res = await api.get('/audit-logs', { params });
      setAuditLogs(res.data.data.items || []);
      setAuditTotal(res.data.data.pagination?.total || 0);
    } catch (err) {
      console.error('Failed to load audit logs', err);
    } finally {
      setLoadingAudit(false);
    }
  };

  // Initial load
  useEffect(() => {
    if (isOwner) {
      fetchDashboardSummary();
      fetchProfitReport();
      fetchProductsAnalytics();
      fetchRecentSales();
      fetchAuditLogs();
    } else {
      fetchSalesmanData();
    }
  }, [isOwner, dateFilter]);

  // Refetch audit logs when action filter changes
  useEffect(() => {
    if (isOwner && activeTab === 'audit') {
      fetchAuditLogs();
    }
  }, [auditFilterAction, activeTab]);

  // Payment Breakdown Pie Chart Data
  const paymentChartData = useMemo(() => {
    if (!dashboard?.paymentBreakdown) return [];
    const { cash, card, bkash, nagad } = dashboard.paymentBreakdown;
    return [
      { name: 'Cash', value: cash, color: '#10B981' }, // Emerald
      { name: 'Card', value: card, color: '#3B82F6' }, // Blue
      { name: 'bKash', value: bkash, color: '#EC4899' }, // Pink
      { name: 'Nagad', value: nagad, color: '#F97316' }, // Orange
    ].filter((item) => item.value > 0);
  }, [dashboard]);

  // Refresh all dashboard metrics
  const handleRefresh = () => {
    if (isOwner) {
      fetchDashboardSummary();
      fetchProfitReport();
      fetchProductsAnalytics();
      fetchRecentSales();
      if (activeTab === 'audit') fetchAuditLogs();
    } else {
      fetchSalesmanData();
    }
  };

  // Salesman stats aggregation
  const salesmanStats = useMemo(() => {
    const totalCollected = salesmanTodaySales.reduce((acc, s) => acc + s.total, 0);
    const billsCount = salesmanTodaySales.length;
    const cashTotal = salesmanTodaySales
      .filter((s) => s.paymentMethod === 'cash')
      .reduce((acc, s) => acc + s.total, 0);
    const digitalTotal = salesmanTodaySales
      .filter((s) => s.paymentMethod !== 'cash')
      .reduce((acc, s) => acc + s.total, 0);

    return {
      totalCollected,
      billsCount,
      cashTotal,
      digitalTotal,
    };
  }, [salesmanTodaySales]);

  // ===========================================================================
  // SALESMAN OVERVIEW VIEW (If authenticated user is Salesman / Cashier)
  // ===========================================================================
  if (!isOwner) {
    return (
      <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-6">
        {/* Sales Staff Welcome Banner */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                Sales Staff Counter Portal
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Register Active
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Welcome back, {user?.name}!
            </h1>
            <p className="text-sm text-slate-500 max-w-lg">
              Manage your counter billing, scan customer products, and check stock availability in real time.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <Link
              to="/pos"
              className="flex items-center justify-center gap-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 px-6 rounded-2xl shadow-lg shadow-emerald-600/25 text-sm transition-all"
            >
              <ShoppingCart className="w-5 h-5" />
              <span>Launch POS Billing [F9]</span>
            </Link>
            <Link
              to="/products"
              className="flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-3.5 px-5 rounded-2xl text-sm transition-all"
            >
              <Boxes className="w-4 h-4 text-slate-600" />
              <span>Browse Catalog</span>
            </Link>
          </div>
        </div>

        {/* Salesman Today's Live Counter KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              My Today's Sales Collection
            </span>
            <h3 className="text-2xl font-black text-emerald-700 mt-1">
              ৳{salesmanStats.totalCollected.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Processed through your register today
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider block">
              My Completed Bills
            </span>
            <h3 className="text-2xl font-black text-indigo-700 mt-1">
              {salesmanStats.billsCount} Bills
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Total customers served today
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Payment Breakdown
            </span>
            <div className="text-sm font-black text-slate-800 mt-1 flex items-center gap-3">
              <span className="text-emerald-700">Cash: ৳{salesmanStats.cashTotal.toFixed(0)}</span>
              <span className="text-slate-300">•</span>
              <span className="text-indigo-600">Digital: ৳{salesmanStats.digitalTotal.toFixed(0)}</span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              bKash, Nagad & Card receipts included
            </p>
          </div>
        </div>

        {/* Keyboard Shortcuts Quick Reference */}
        <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-emerald-400 font-bold">
              ⌨️
            </div>
            <div>
              <h4 className="font-bold text-sm text-white">POS Keyboard Shortcuts Cheat Sheet</h4>
              <p className="text-xs text-slate-400">Master these shortcuts to serve customers 3x faster</p>
            </div>
          </div>
          <div className="flex items-center flex-wrap gap-2 text-xs font-mono font-bold">
            <span className="px-2.5 py-1 bg-slate-800 rounded-lg text-emerald-400 border border-slate-700">[F9] Complete Bill</span>
            <span className="px-2.5 py-1 bg-slate-800 rounded-lg text-blue-400 border border-slate-700">[Enter] Scan Barcode</span>
            <span className="px-2.5 py-1 bg-slate-800 rounded-lg text-amber-400 border border-slate-700">[F2] Search Products</span>
          </div>
        </div>

        {/* Recent Bills Issued by this Salesman */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-600" />
              <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">
                My Recent Completed Bills ({salesmanTodaySales.length})
              </h4>
            </div>
            <Link
              to="/pos"
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
            >
              <span>Go to Billing</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Customer Phone</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Total Amount</th>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {loadingSalesmanStats ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">Loading today's bills...</td>
                  </tr>
                ) : salesmanTodaySales.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No sales recorded by you today yet. Ready for your first customer!
                    </td>
                  </tr>
                ) : (
                  salesmanTodaySales.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{s.invoiceNo}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{s.customerPhone || '—'}</td>
                      <td className="py-3 px-4 font-medium">{s.items?.length || 0} items</td>
                      <td className="py-3 px-4">
                        <span className="uppercase text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {s.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-black text-slate-900">
                        ৳{s.total.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-slate-500 text-[11px]">
                        {new Date(s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedReceiptSale(s)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-emerald-700 bg-slate-100 hover:bg-emerald-50 px-2.5 py-1 rounded-lg transition-all"
                        >
                          <Printer className="w-3 h-3" />
                          <span>Reprint</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Reprint Modal */}
        {selectedReceiptSale && (
          <PrintReceiptModal
            sale={selectedReceiptSale}
            onClose={() => setSelectedReceiptSale(null)}
            onNewSale={() => setSelectedReceiptSale(null)}
          />
        )}
      </div>
    );
  }

  // ===========================================================================
  // OWNER EXECUTIVE ANALYTICS DASHBOARD
  // ===========================================================================
  const dateFilterLabel =
    dateFilter === 'today'
      ? 'Today'
      : dateFilter === '7days'
      ? 'Last 7 Days'
      : dateFilter === '30days'
      ? 'Last 30 Days'
      : 'All Time';

  const revenueDisplay =
    dateFilter === 'today'
      ? dashboard?.todaySalesTotal ?? profitSummary?.totalRevenue ?? 0
      : profitSummary?.totalRevenue ?? 0;

  const profitDisplay =
    dateFilter === 'today'
      ? dashboard?.todayProfitTotal ?? profitSummary?.grossProfit ?? 0
      : profitSummary?.grossProfit ?? 0;

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
      {/* 1. TOP HEADER & DATE RANGE FILTER CONTROLS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold shadow-xs">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Store Analytics & Financial Intelligence
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Real-time sales, net profit calculations, inventory valuations, and audit trail
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Date Filter Pills */}
          <div className="flex items-center bg-white border border-slate-200 p-1 rounded-2xl shadow-xs text-xs font-bold">
            {(['today', '7days', '30days', 'all'] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setDateFilter(preset)}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  dateFilter === preset
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {preset === 'today' && 'Today'}
                {preset === '7days' && 'Last 7 Days'}
                {preset === '30days' && 'Last 30 Days'}
                {preset === 'all' && 'All Time'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            className="p-2.5 text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-xs transition-colors"
            title="Refresh All Analytics"
          >
            <RefreshCw className={`w-4 h-4 ${loadingDashboard ? 'animate-spin text-emerald-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. MISSION CONTROL QUICK NAVIGATION SHORTCUTS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          to="/pos"
          className="flex items-center gap-3 p-3.5 bg-white hover:bg-emerald-50/40 rounded-2xl border border-slate-200 hover:border-emerald-300 shadow-xs transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center transition-all">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold text-xs text-slate-800 block group-hover:text-emerald-950">
              POS Counter Bill
            </span>
            <span className="text-[10px] text-slate-400 font-medium">Quick [F9] Launch</span>
          </div>
        </Link>

        <Link
          to="/products"
          className="flex items-center gap-3 p-3.5 bg-white hover:bg-blue-50/40 rounded-2xl border border-slate-200 hover:border-blue-300 shadow-xs transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center transition-all">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold text-xs text-slate-800 block group-hover:text-blue-950">
              Product Inventory
            </span>
            <span className="text-[10px] text-slate-400 font-medium">Stock & Pricing</span>
          </div>
        </Link>

        <Link
          to="/purchase-orders"
          className="flex items-center gap-3 p-3.5 bg-white hover:bg-indigo-50/40 rounded-2xl border border-slate-200 hover:border-indigo-300 shadow-xs transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center transition-all">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold text-xs text-slate-800 block group-hover:text-indigo-950">
              Purchase Orders
            </span>
            <span className="text-[10px] text-slate-400 font-medium">Vendors & Restock</span>
          </div>
        </Link>

        <Link
          to="/reports"
          className="flex items-center gap-3 p-3.5 bg-white hover:bg-purple-50/40 rounded-2xl border border-slate-200 hover:border-purple-300 shadow-xs transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white flex items-center justify-center transition-all">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold text-xs text-slate-800 block group-hover:text-purple-950">
              Business Reports
            </span>
            <span className="text-[10px] text-slate-400 font-medium">Profits & Audit</span>
          </div>
        </Link>
      </div>

      {/* 3. 4 CORE EXECUTIVE KPI METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Revenue */}
        <Link
          to="/reports?tab=profits"
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-all flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              {dateFilter === 'today' ? "Today's Revenue" : `${dateFilterLabel} Revenue`}
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900">
              ৳{revenueDisplay.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-1">
              {dateFilter === 'today'
                ? `Completed ${dashboard?.todayBillsCount || 0} counter bills today`
                : `Total ${profitSummary?.totalBillsCount || 0} bills • Today: ৳${(dashboard?.todaySalesTotal || 0).toLocaleString()}`}
            </p>
          </div>
        </Link>

        {/* Card 2: Net Gross Profit */}
        <Link
          to="/reports?tab=profits"
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-300 transition-all flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
              {dateFilter === 'today' ? "Today's Net Profit" : `${dateFilterLabel} Profit`}
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-indigo-700">
              ৳{profitDisplay.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-1">
              Margin: <strong className="text-emerald-700">{profitSummary?.profitMarginPercent || 0}%</strong>
              {dateFilter !== 'today' && ` • Today: ৳${(dashboard?.todayProfitTotal || 0).toLocaleString()}`}
            </p>
          </div>
        </Link>

        {/* Card 3: Inventory Valuation */}
        <Link
          to="/products"
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 transition-all flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
              Inventory Valuation
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Boxes className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900">
              ৳{(dashboard?.totalInventoryRetailValue || 0).toLocaleString('en-US', { minimumFractionDigits: 0 })}
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-1">
              Wholesale Cost: ৳{(dashboard?.totalInventoryCostValue || 0).toLocaleString('en-US', { minimumFractionDigits: 0 })}
            </p>
          </div>
        </Link>

        {/* Card 4: Inventory Health Alerts */}
        <Link
          to="/products?tab=low-stock"
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-amber-300 transition-all flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">
              Stock Alerts
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-black text-slate-900">
                {(dashboard?.lowStockCount || 0) + (dashboard?.outOfStockCount || 0)}
              </h3>
              <span className="text-xs text-slate-400 font-bold">items need attention</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-2">
              <span className="text-amber-700 font-bold">{dashboard?.lowStockCount || 0} Low Stock</span>
              <span>•</span>
              <span className="text-rose-600 font-bold">{dashboard?.outOfStockCount || 0} Stock Out</span>
            </div>
          </div>
        </Link>
      </div>

      {/* 4. CHARTS ROW: REVENUE VS PROFIT AREA CHART & PAYMENT METHOD PIE CHART */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart: Daily Revenue vs Profit Trend */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                Revenue & Gross Profit Trend
              </h3>
              <p className="text-xs text-slate-400">
                Sales and profit timeline for {dateFilterLabel.toLowerCase()}
              </p>
            </div>
            {profitSummary && (
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">
                  Average Margin
                </span>
                <span className="text-sm font-black text-emerald-700">
                  {profitSummary.profitMarginPercent}%
                </span>
              </div>
            )}
          </div>

          <div className="h-64 sm:h-72 min-h-[260px] w-full">
            {loadingProfit ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Loading sales trend...
              </div>
            ) : timeline.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-xs text-slate-400">
                <Calendar className="w-8 h-8 text-slate-300 mb-2" />
                <span>No sales records found in this timeframe.</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: '#94A3B8' }}
                    tickFormatter={(val) => {
                      if (!val || typeof val !== 'string') return '';
                      const parts = val.split('-');
                      if (parts.length === 3) {
                        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                        const m = parseInt(parts[1], 10) - 1;
                        return `${parseInt(parts[2], 10)} ${monthNames[m] || ''}`;
                      }
                      return val;
                    }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: '#94A3B8' }}
                    tickFormatter={(val) => `৳${val}`}
                  />
                  <Tooltip
                    labelFormatter={(label) => {
                      if (!label || typeof label !== 'string') return label;
                      const parts = label.split('-');
                      if (parts.length === 3) {
                        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                        const m = parseInt(parts[1], 10) - 1;
                        return `${parseInt(parts[2], 10)} ${monthNames[m] || ''} ${parts[0]}`;
                      }
                      return label;
                    }}
                    formatter={(value: any, name: any, item: any) => {
                      const isRevenue =
                        String(name).toLowerCase() === 'revenue' || item?.dataKey === 'revenue';
                      return [
                        `৳${Number(value).toFixed(2)}`,
                        isRevenue ? 'Revenue' : 'Net Profit',
                      ];
                    }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                      fontSize: '12px',
                    }}
                  />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    iconType="circle"
                    wrapperStyle={{ fontSize: '11px', paddingBottom: '10px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#revenueGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="profit"
                    name="Net Profit"
                    stroke="#6366F1"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#profitGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Secondary Chart: Today's Payment Methods Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
              Today's Payment Methods
            </h3>
            <p className="text-xs text-slate-400">
              Breakdown of counter revenue by payment type
            </p>
          </div>

          <div className="h-56 sm:h-64 min-h-[220px] w-full flex items-center justify-center">
            {paymentChartData.length === 0 ? (
              <div className="text-center text-xs text-slate-400">
                <CreditCard className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <span>No payments logged today yet.</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {paymentChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any) => [`৳${Number(val).toFixed(2)}`, 'Collected']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Total Bills Completed Today:</span>
            <strong className="text-slate-800">{dashboard?.todayBillsCount || 0}</strong>
          </div>
        </div>
      </div>

      {/* 5. BOTTOM SECTION: TABS SWITCHER (BEST SELLERS, SLOW MOVING, RECENT RECEIPTS, AUDIT) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Navigation Tabs Header */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab('trends')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'trends'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Financial Profit Summary</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('bestsellers')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'bestsellers'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-amber-500" />
              <span>Top Selling Products ({bestSellers.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('slowmoving')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'slowmoving'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-blue-500" />
              <span>Slow-Moving Stock ({slowMoving.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('receipts')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'receipts'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Receipt className="w-3.5 h-3.5 text-emerald-600" />
              <span>Recent Sales Receipts ({recentSales.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('audit')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'audit'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>System Audit Logs ({auditTotal})</span>
            </button>
          </div>

          {/* Audit Action Filter (Only shown when audit tab is active) */}
          {activeTab === 'audit' && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Filter Action:</span>
              <select
                value={auditFilterAction}
                onChange={(e) => setAuditFilterAction(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="all">All Audit Actions</option>
                <option value="PRICE_CHANGE">Price Changes</option>
                <option value="STOCK_ADJUSTMENT">Stock Adjustments</option>
                <option value="SALE_VOIDED">Sale Voided</option>
                <option value="STAFF_STATUS_CHANGE">Staff Status</option>
                <option value="PURCHASE_RECEIVED">PO Goods Received</option>
              </select>
            </div>
          )}
        </div>

        {/* Tab Body Contents */}
        <div className="p-4 sm:p-6">
          {/* TAB 1: FINANCIAL PROFIT BREAKDOWN */}
          {activeTab === 'trends' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100">
                  <span className="text-xs font-bold text-emerald-800 uppercase block mb-1">
                    Total Period Revenue
                  </span>
                  <span className="text-2xl font-black text-emerald-900">
                    ৳{(profitSummary?.totalRevenue || 0).toFixed(2)}
                  </span>
                  <span className="text-xs text-emerald-700 block mt-1">
                    From {profitSummary?.totalBillsCount || 0} customer bills
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="text-xs font-bold text-slate-500 uppercase block mb-1">
                    Wholesale Cost of Goods
                  </span>
                  <span className="text-2xl font-black text-slate-900">
                    ৳{(profitSummary?.totalCost || 0).toFixed(2)}
                  </span>
                  <span className="text-xs text-slate-500 block mt-1">
                    Total {profitSummary?.itemsCount || 0} product units sold
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100">
                  <span className="text-xs font-bold text-indigo-800 uppercase block mb-1">
                    Gross Net Profit
                  </span>
                  <span className="text-2xl font-black text-indigo-900">
                    ৳{(profitSummary?.grossProfit || 0).toFixed(2)}
                  </span>
                  <span className="text-xs text-indigo-700 block mt-1 font-bold">
                    Net Profit Margin: {profitSummary?.profitMarginPercent || 0}%
                  </span>
                </div>
              </div>

              {/* Timeline Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden mt-4">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-extrabold text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Completed Bills</th>
                      <th className="px-5 py-3">Revenue (৳)</th>
                      <th className="px-5 py-3">Cost of Goods (৳)</th>
                      <th className="px-5 py-3 text-right">Gross Profit (৳)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {timeline.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-slate-400">
                          No sales data for this period
                        </td>
                      </tr>
                    ) : (
                      timeline.map((row) => (
                        <tr key={row.date} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3 font-bold text-slate-900 font-mono">
                            {row.date}
                          </td>
                          <td className="px-5 py-3">{row.billsCount} bills</td>
                          <td className="px-5 py-3 font-semibold text-slate-900">
                            ৳{row.revenue.toFixed(2)}
                          </td>
                          <td className="px-5 py-3 text-slate-500">
                            ৳{row.cost.toFixed(2)}
                          </td>
                          <td className="px-5 py-3 text-right font-extrabold text-emerald-700">
                            +৳{row.profit.toFixed(2)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: BEST SELLERS */}
          {activeTab === 'bestsellers' && (
            <div className="border border-slate-200 rounded-2xl overflow-hidden animate-in fade-in duration-150">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-extrabold text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Rank & Product</th>
                    <th className="px-5 py-3">SKU</th>
                    <th className="px-5 py-3">Total Sold</th>
                    <th className="px-5 py-3">Revenue (৳)</th>
                    <th className="px-5 py-3 text-right">Net Profit (৳)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {bestSellers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-400">
                        No sales recorded for this timeframe
                      </td>
                    </tr>
                  ) : (
                    bestSellers.map((item, idx) => (
                      <tr key={item.productId} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center font-black text-xs ${
                                idx === 0
                                  ? 'bg-amber-100 text-amber-800'
                                  : idx === 1
                                  ? 'bg-slate-200 text-slate-700'
                                  : idx === 2
                                  ? 'bg-orange-100 text-orange-800'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <span className="font-extrabold text-slate-900">{item.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 font-mono text-slate-400 text-[11px]">
                          {item.sku}
                        </td>
                        <td className="px-5 py-3 font-bold text-slate-800">
                          {item.totalQtySold} {item.unit}
                        </td>
                        <td className="px-5 py-3 font-semibold text-slate-900">
                          ৳{item.totalRevenue.toFixed(2)}
                        </td>
                        <td className="px-5 py-3 text-right font-black text-emerald-700">
                          +৳{item.profit.toFixed(2)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: SLOW MOVING INVENTORY */}
          {activeTab === 'slowmoving' && (
            <div className="border border-slate-200 rounded-2xl overflow-hidden animate-in fade-in duration-150">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-extrabold text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Product Name</th>
                    <th className="px-5 py-3">SKU</th>
                    <th className="px-5 py-3">Current Stock</th>
                    <th className="px-5 py-3">Retail Price</th>
                    <th className="px-5 py-3">Locked Capital</th>
                    <th className="px-5 py-3 text-right">Days Without Sale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {slowMoving.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        No slow moving inventory detected
                      </td>
                    </tr>
                  ) : (
                    slowMoving.map((item) => {
                      const lockedCapital = item.stock * (item.purchasePrice || item.sellingPrice);
                      return (
                        <tr key={item.productId} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3 font-bold text-slate-900">{item.name}</td>
                          <td className="px-5 py-3 font-mono text-slate-400 text-[11px]">
                            {item.sku}
                          </td>
                          <td className="px-5 py-3 font-extrabold text-slate-800">
                            {item.stock} {item.unit}
                          </td>
                          <td className="px-5 py-3">৳{item.sellingPrice.toFixed(2)}</td>
                          <td className="px-5 py-3 font-semibold text-slate-700">
                            ৳{lockedCapital.toFixed(2)}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg">
                              <Clock className="w-3 h-3 text-amber-600" />
                              <span>{item.daysWithoutSale} days</span>
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 4: RECENT COUNTER SALES RECEIPTS */}
          {activeTab === 'receipts' && (
            <div className="border border-slate-200 rounded-2xl overflow-hidden animate-in fade-in duration-150">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-extrabold text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Invoice #</th>
                    <th className="px-5 py-3">Customer Phone</th>
                    <th className="px-5 py-3">Items Count</th>
                    <th className="px-5 py-3">Payment Method</th>
                    <th className="px-5 py-3 text-right">Total Amount (৳)</th>
                    <th className="px-5 py-3">Salesman</th>
                    <th className="px-5 py-3">Date & Time</th>
                    <th className="px-5 py-3 text-center">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {loadingRecentSales ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        Loading recent counter receipts...
                      </td>
                    </tr>
                  ) : recentSales.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        No completed counter sales found
                      </td>
                    </tr>
                  ) : (
                    recentSales.map((sale) => {
                      const cashierName =
                        typeof sale.salesman === 'object' && sale.salesman !== null
                          ? (sale.salesman as any).name
                          : 'Staff';

                      return (
                        <tr key={sale._id} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3 font-mono font-bold text-slate-900">
                            {sale.invoiceNo}
                          </td>
                          <td className="px-5 py-3 font-mono text-slate-600">
                            {sale.customerPhone || '—'}
                          </td>
                          <td className="px-5 py-3 font-medium">
                            {sale.items?.length || 0} items
                          </td>
                          <td className="px-5 py-3">
                            <span className="uppercase text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                              {sale.paymentMethod}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right font-black text-slate-900">
                            ৳{sale.total.toFixed(2)}
                          </td>
                          <td className="px-5 py-3 font-medium text-slate-700">
                            {cashierName}
                          </td>
                          <td className="px-5 py-3 text-slate-500 text-[11px]">
                            {new Date(sale.createdAt).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="px-5 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => setSelectedReceiptSale(sale)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-emerald-700 bg-slate-100 hover:bg-emerald-50 px-2.5 py-1 rounded-lg transition-all"
                            >
                              <Printer className="w-3 h-3" />
                              <span>Reprint</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 5: SYSTEM AUDIT LOGS */}
          {activeTab === 'audit' && (
            <div className="border border-slate-200 rounded-2xl overflow-hidden animate-in fade-in duration-150">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-extrabold text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Timestamp</th>
                    <th className="px-5 py-3">Initiated By</th>
                    <th className="px-5 py-3">Action Type</th>
                    <th className="px-5 py-3">Entity</th>
                    <th className="px-5 py-3">Audit Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {loadingAudit ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-400">
                        Loading audit logs...
                      </td>
                    </tr>
                  ) : auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-400">
                        No audit events recorded for this filter
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => {
                      const userName =
                        typeof log.user === 'object' && log.user !== null
                          ? (log.user as any).name
                          : 'Staff';

                      return (
                        <tr key={log._id} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3 font-mono text-slate-400 text-[11px]">
                            {new Date(log.createdAt).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>

                          <td className="px-5 py-3 font-bold text-slate-800">{userName}</td>

                          <td className="px-5 py-3">
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                log.action === 'PRICE_CHANGE'
                                  ? 'bg-blue-100 text-blue-800'
                                  : log.action === 'STOCK_ADJUSTMENT'
                                  ? 'bg-amber-100 text-amber-800'
                                  : log.action === 'SALE_VOIDED'
                                  ? 'bg-rose-100 text-rose-800'
                                  : log.action === 'PURCHASE_RECEIVED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {log.action}
                            </span>
                          </td>

                          <td className="px-5 py-3 font-semibold text-slate-700">{log.entity}</td>

                          <td className="px-5 py-3 text-slate-600">{log.details || '—'}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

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

export default DashboardPage;
