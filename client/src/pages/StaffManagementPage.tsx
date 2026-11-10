import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { UserDto, SaleDto, CreateSalesmanInput, UpdateSalesmanInput } from '@shopsphere/shared';
import { PrintReceiptModal } from '../components/PrintReceiptModal';
import { 
  Users, 
  UserPlus, 
  Search, 
  Phone, 
  Mail, 
  Calendar, 
  Edit2, 
  KeyRound, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  X,
  Lock,
  TrendingUp,
  Award,
  ShoppingCart,
  Eye,
  Receipt,
  Printer,
  Clock,
  UserCheck,
  ShieldCheck,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';

export const StaffManagementPage: React.FC = () => {
  const { toast, confirm } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as 'accounts' | 'performance') || 'accounts';

  const [salesmen, setSalesmen] = useState<UserDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [periodFilter, setPeriodFilter] = useState<'all' | 'today' | '7days' | 'month'>('all');

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingSalesman, setEditingSalesman] = useState<UserDto | null>(null);
  const [passwordModalSalesman, setPasswordModalSalesman] = useState<UserDto | null>(null);

  // Sales performance drawer / customer bills modal
  const [viewingSalesman, setViewingSalesman] = useState<UserDto | null>(null);
  const [salesmanBills, setSalesmanBills] = useState<SaleDto[]>([]);
  const [loadingBills, setLoadingBills] = useState<boolean>(false);
  const [selectedReceiptSale, setSelectedReceiptSale] = useState<SaleDto | null>(null);

  // Form states
  const [addForm, setAddForm] = useState<CreateSalesmanInput>({
    name: '',
    phone: '',
    email: '',
    password: '',
  });

  const [editForm, setEditForm] = useState<{ name: string; phone: string }>({
    name: '',
    phone: '',
  });

  const [newPassword, setNewPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Tab switch handler
  const handleTabSwitch = (tab: 'accounts' | 'performance') => {
    setSearchParams({ tab });
  };

  // Helpers
  const formatCurrency = (amount: number = 0) => {
    return `৳${Number(amount || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return 'No sales yet';
    const d = new Date(dateStr);
    return d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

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

  // Fetch salesmen with aggregated performance
  const fetchSalesmen = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (searchQuery) params.q = searchQuery;
      if (statusFilter !== 'all') params.status = statusFilter;

      const range = getDateRange(periodFilter);
      if (range.startDate) params.startDate = range.startDate;
      if (range.endDate) params.endDate = range.endDate;

      const res = await api.get<{ success: boolean; data: UserDto[] }>('/users', { params });
      setSalesmen(res.data.data);
    } catch (err: any) {
      console.error('Failed to load salesmen', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSalesmen();
  }, [statusFilter, periodFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchSalesmen();
  };

  // Fetch specific salesman's customer bills
  const handleOpenSalesDrawer = async (salesman: UserDto) => {
    setViewingSalesman(salesman);
    setLoadingBills(true);
    try {
      const res = await api.get<{ success: boolean; data: SaleDto[] }>('/sales', {
        params: { salesman: salesman._id, limit: 50 },
      });
      setSalesmanBills(res.data.data || []);
    } catch (err: any) {
      console.error('Failed to fetch salesman customer bills', err);
      toast.error('Could not load salesman customer receipts');
    } finally {
      setLoadingBills(false);
    }
  };

  // Add Salesman
  const handleAddSalesman = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setActionLoading(true);

    try {
      await api.post('/users', addForm);
      toast.success('Salesman created successfully!');
      setIsAddModalOpen(false);
      setAddForm({ name: '', phone: '', email: '', password: '' });
      fetchSalesmen();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to create salesman';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  // Edit Salesman Details
  const handleEditSalesman = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSalesman) return;
    setFormError(null);
    setActionLoading(true);

    try {
      await api.patch(`/users/${editingSalesman._id}`, editForm);
      toast.success('Salesman details updated!');
      setEditingSalesman(null);
      fetchSalesmen();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to update salesman';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  // Reset Password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModalSalesman) return;
    setFormError(null);
    setActionLoading(true);

    try {
      await api.patch(`/users/${passwordModalSalesman._id}`, { password: newPassword });
      toast.success(`Password updated for ${passwordModalSalesman.name}`);
      setPasswordModalSalesman(null);
      setNewPassword('');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to reset password';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  // Toggle Active/Inactive Status (Deactivate instead of Delete)
  const handleToggleStatus = async (salesman: UserDto) => {
    const action = salesman.isActive ? 'deactivate' : 'activate';
    const isConfirmed = await confirm({
      title: `${action === 'activate' ? 'Activate' : 'Deactivate'} Staff Member`,
      message: `Are you sure you want to ${action} ${salesman.name}?`,
      confirmText: action === 'activate' ? 'Activate Staff' : 'Deactivate Staff',
      type: action === 'activate' ? 'info' : 'warning',
    });
    if (!isConfirmed) return;

    try {
      await api.patch(`/users/${salesman._id}`, { isActive: !salesman.isActive });
      toast.success(`Salesman ${salesman.name} has been ${action}d.`);
      fetchSalesmen();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to change status');
    }
  };

  // Summary Metrics calculations
  const totalSalesmenCount = salesmen.length;
  const activeSalesmenCount = salesmen.filter((s) => s.isActive).length;
  const inactiveSalesmenCount = totalSalesmenCount - activeSalesmenCount;

  const totalSalesVolume = salesmen.reduce(
    (acc, s) => acc + (s.performance?.periodSalesAmount ?? s.performance?.totalSalesAmount ?? 0),
    0
  );
  const totalTodaySalesVolume = salesmen.reduce(
    (acc, s) => acc + (s.performance?.todaySalesAmount ?? 0),
    0
  );

  const totalCustomersServed = salesmen.reduce(
    (acc, s) => acc + (s.performance?.periodCustomersHandled ?? s.performance?.customersHandled ?? 0),
    0
  );
  const totalTodayCustomers = salesmen.reduce(
    (acc, s) => acc + (s.performance?.todayCustomersHandled ?? 0),
    0
  );

  // Find top performer by sales volume
  const topSalesman = [...salesmen].sort((a, b) => {
    const aSales = a.performance?.periodSalesAmount ?? a.performance?.totalSalesAmount ?? 0;
    const bSales = b.performance?.periodSalesAmount ?? b.performance?.totalSalesAmount ?? 0;
    return bSales - aSales;
  })[0];

  const periodLabel =
    periodFilter === 'today'
      ? 'Today'
      : periodFilter === '7days'
      ? 'Last 7 Days'
      : periodFilter === 'month'
      ? 'This Month'
      : 'All Time';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${
              activeTab === 'performance' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-900 text-white'
            }`}>
              {activeTab === 'performance' ? (
                <TrendingUp className="w-6 h-6" />
              ) : (
                <UserCheck className="w-6 h-6" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                {activeTab === 'performance' ? 'Salesman Sales Performance' : 'Staff & Account Management'}
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                {activeTab === 'performance'
                  ? 'Track counter sales revenue, completed customer bills, and individual sales history'
                  : 'Create and manage counter salesman login accounts, credentials, and access permissions'}
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            setFormError(null);
            setIsAddModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl shadow-md shadow-emerald-600/20 text-sm transition-all"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add New Salesman</span>
        </button>
      </div>

      {/* Submenu Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => handleTabSwitch('accounts')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'accounts'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Account Manage</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ml-1 ${
            activeTab === 'accounts' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
          }`}>
            {totalSalesmenCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSwitch('performance')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'performance'
              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Performance</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ml-1 ${
            activeTab === 'performance' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
          }`}>
            {totalCustomersServed} Bills
          </span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: ACCOUNT MANAGE VIEW */}
      {/* ========================================================================= */}
      {activeTab === 'accounts' && (
        <div className="space-y-6">
          {/* Quick Account KPI Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Staff Accounts</span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-slate-900">{totalSalesmenCount}</span>
                <span className="text-xs font-medium text-slate-500">Salesmen</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">Registered POS counter credentials</p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Counters</span>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-emerald-600">{activeSalesmenCount}</span>
                <span className="text-xs font-medium text-slate-500">Allowed Login</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">Staff with active POS login access</p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Deactivated Accounts</span>
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <XCircle className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-slate-700">{inactiveSalesmenCount}</span>
                <span className="text-xs font-medium text-slate-500">Suspended</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">Cannot sign in or create POS bills</p>
            </div>

            <div className="bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent bg-white rounded-2xl p-5 border border-emerald-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Counter Credentials
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-2">
                  Full control to reset staff passwords, update phone numbers, and toggle account access.
                </p>
              </div>
              <button
                onClick={() => {
                  setFormError(null);
                  setIsAddModalOpen(true);
                }}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800"
              >
                <span>Add new counter login</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row gap-4 justify-between items-center shadow-sm">
            <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search staff by name, phone, email..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
              />
            </form>

            <div className="flex items-center gap-1.5 self-stretch sm:self-auto justify-end">
              {(['all', 'active', 'inactive'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-colors ${
                    statusFilter === tab
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Staff Accounts Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-16 text-center text-slate-500 text-sm">
                <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                Loading staff accounts...
              </div>
            ) : salesmen.length === 0 ? (
              <div className="py-16 text-center text-slate-500">
                <Users className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                <h3 className="text-base font-bold text-slate-700">No salesmen found</h3>
                <p className="text-xs text-slate-400 mt-1">Add your first counter salesman using the button above.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-4">Salesman</th>
                      <th className="px-6 py-4">Contact Info (Login ID)</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Joined Date</th>
                      <th className="px-6 py-4 text-right">Account Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {salesmen.map((salesman) => (
                      <tr key={salesman._id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center flex-shrink-0">
                              {salesman.name
                                .split(' ')
                                .map((n) => n[0])
                                .slice(0, 2)
                                .join('')
                                .toUpperCase()}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900">{salesman.name}</div>
                              <div className="text-xs text-slate-400 capitalize">{salesman.role}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 space-y-0.5">
                          <div className="flex items-center gap-1.5 text-xs text-slate-700">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            <span>{salesman.phone}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            <span>{salesman.email}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {salesman.isActive ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle className="w-3 h-3" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              <XCircle className="w-3 h-3" />
                              Deactivated
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-500">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {new Date(salesman.createdAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {/* Edit details */}
                            <button
                              onClick={() => {
                                setEditingSalesman(salesman);
                                setEditForm({ name: salesman.name, phone: salesman.phone });
                                setFormError(null);
                              }}
                              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Edit Salesman Info"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>

                            {/* Reset password */}
                            <button
                              onClick={() => {
                                setPasswordModalSalesman(salesman);
                                setNewPassword('');
                                setFormError(null);
                              }}
                              className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                              title="Reset Login Password"
                            >
                              <KeyRound className="w-4 h-4" />
                            </button>

                            {/* Toggle active / deactive */}
                            <button
                              onClick={() => handleToggleStatus(salesman)}
                              className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-colors ${
                                salesman.isActive
                                  ? 'text-rose-600 border-rose-200 hover:bg-rose-50'
                                  : 'text-emerald-600 border-emerald-200 hover:bg-emerald-50'
                              }`}
                            >
                              {salesman.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: PERFORMANCE VIEW */}
      {/* ========================================================================= */}
      {activeTab === 'performance' && (
        <div className="space-y-6">
          {/* Top 4 KPI Executive Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total Sales Staff */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Sales Staff</span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-slate-900">{totalSalesmenCount}</span>
                <span className="text-xs font-medium text-slate-500">Salesmen</span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                  <CheckCircle className="w-3 h-3" />
                  {activeSalesmenCount} Active Counters
                </span>
              </div>
            </div>

            {/* Card 2: Total Staff Sales Volume */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Staff Sales Volume</span>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-2xl font-extrabold text-emerald-600 tracking-tight">
                  {formatCurrency(totalSalesVolume)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>Filter: <strong className="text-slate-700">{periodLabel}</strong></span>
                <span>Today: <strong className="text-emerald-700">{formatCurrency(totalTodaySalesVolume)}</strong></span>
              </div>
            </div>

            {/* Card 3: Total Customers Served */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Customers Handled</span>
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <ShoppingCart className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-indigo-600">{totalCustomersServed}</span>
                <span className="text-xs font-semibold text-slate-500">Customer Bills</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>Average per staff: <strong className="text-slate-700">{totalSalesmenCount > 0 ? (totalCustomersServed / totalSalesmenCount).toFixed(1) : 0}</strong></span>
                <span>Today: <strong className="text-indigo-700">{totalTodayCustomers} bills</strong></span>
              </div>
            </div>

            {/* Card 4: Top Performing Salesman */}
            <div className="bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent bg-white rounded-2xl p-5 border border-amber-200/80 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-600" />
                  Top Counter Performer
                </span>
                <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-xs">
                  #1
                </span>
              </div>
              {topSalesman && (topSalesman.performance?.totalSalesAmount ?? 0) > 0 ? (
                <div className="mt-3">
                  <div className="font-extrabold text-slate-900 text-base truncate">{topSalesman.name}</div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-700">
                      {formatCurrency(topSalesman.performance?.periodSalesAmount ?? topSalesman.performance?.totalSalesAmount)}
                    </span>
                    <span className="font-medium text-slate-500">
                      {topSalesman.performance?.periodCustomersHandled ?? topSalesman.performance?.customersHandled ?? 0} bills handled
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-3 text-xs text-slate-400">No completed sales yet</div>
              )}
            </div>
          </div>

          {/* Filters & Search Toolbar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col lg:flex-row gap-4 justify-between items-center shadow-sm">
            <form onSubmit={handleSearchSubmit} className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search staff by name, phone, email..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
              />
            </form>

            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-end">
              {/* Timeframe Filter Pills */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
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

              <div className="h-5 w-px bg-slate-200 hidden sm:block" />

              {/* Status Filter */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {(['all', 'active', 'inactive'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                      statusFilter === tab
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sales Performance Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-16 text-center text-slate-500 text-sm">
                <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                Loading sales performance data...
              </div>
            ) : salesmen.length === 0 ? (
              <div className="py-16 text-center text-slate-500">
                <Users className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                <h3 className="text-base font-bold text-slate-700">No salesmen found</h3>
                <p className="text-xs text-slate-400 mt-1">Add your first counter salesman using the button above.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Salesman</th>
                      <th className="px-5 py-4">Contact Details</th>
                      <th className="px-5 py-4">Sales Handled ({periodLabel})</th>
                      <th className="px-5 py-4">Customers Handled</th>
                      <th className="px-5 py-4">Avg Ticket Size</th>
                      <th className="px-5 py-4">Last Active</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {salesmen.map((salesman) => {
                      const perf = salesman.performance;
                      const displaySales =
                        periodFilter !== 'all' && perf?.periodSalesAmount !== undefined
                          ? perf.periodSalesAmount
                          : perf?.totalSalesAmount ?? 0;
                      const displayCustomers =
                        periodFilter !== 'all' && perf?.periodCustomersHandled !== undefined
                          ? perf.periodCustomersHandled
                          : perf?.customersHandled ?? 0;

                      return (
                        <tr key={salesman._id} className="hover:bg-slate-50/80 transition-colors">
                          {/* Salesman Profile */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center flex-shrink-0">
                                {salesman.name
                                  .split(' ')
                                  .map((n) => n[0])
                                  .slice(0, 2)
                                  .join('')
                                  .toUpperCase()}
                              </div>
                              <div>
                                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                  <span>{salesman.name}</span>
                                  {topSalesman?._id === salesman._id && (displaySales > 0) && (
                                    <span className="inline-flex items-center gap-0.5 text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.2 rounded-full">
                                      <Award className="w-2.5 h-2.5 text-amber-600" />
                                      Top
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-400 capitalize">{salesman.role}</div>
                              </div>
                            </div>
                          </td>

                          {/* Contact Info */}
                          <td className="px-5 py-4 space-y-0.5">
                            <div className="flex items-center gap-1.5 text-xs text-slate-700">
                              <Phone className="w-3.5 h-3.5 text-slate-400" />
                              <span>{salesman.phone}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500">
                              <Mail className="w-3.5 h-3.5 text-slate-400" />
                              <span>{salesman.email}</span>
                            </div>
                          </td>

                          {/* Sales Handled */}
                          <td className="px-5 py-4">
                            <div className="font-extrabold text-emerald-600 text-sm">
                              {formatCurrency(displaySales)}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Today: <span className="font-semibold text-slate-600">{formatCurrency(perf?.todaySalesAmount ?? 0)}</span>
                            </div>
                          </td>

                          {/* Customers Handled */}
                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                              <ShoppingCart className="w-3 h-3" />
                              {displayCustomers} Customers
                            </span>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              Today: <span className="font-semibold text-slate-600">{perf?.todayCustomersHandled ?? 0} bills</span>
                            </div>
                          </td>

                          {/* Avg Ticket Size */}
                          <td className="px-5 py-4 text-xs font-semibold text-slate-700">
                            {formatCurrency(perf?.avgBillAmount ?? 0)}
                            <span className="text-[10px] text-slate-400 block font-normal">per bill</span>
                          </td>

                          {/* Last Active */}
                          <td className="px-5 py-4 text-xs text-slate-500">
                            {perf?.lastActiveAt ? (
                              <div className="flex items-center gap-1 text-slate-700 font-medium">
                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                <span>{formatDateTime(perf.lastActiveAt)}</span>
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">No sales yet</span>
                            )}
                          </td>

                          {/* Status */}
                          <td className="px-5 py-4">
                            {salesman.isActive ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle className="w-3 h-3" />
                                Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                <XCircle className="w-3 h-3" />
                                Deactivated
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {/* View Sales Receipts Button */}
                              <button
                                onClick={() => handleOpenSalesDrawer(salesman)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold transition-colors shadow-sm"
                                title="View Customer Bills & Receipts"
                              >
                                <Eye className="w-3.5 h-3.5 text-emerald-600" />
                                <span>View Sales</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: Sales Performance & Customer Bills History */}
      {/* ========================================================================= */}
      {viewingSalesman && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 shadow-2xl border border-slate-100 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 font-bold text-base flex items-center justify-center">
                  {viewingSalesman.name
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <span>{viewingSalesman.name}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-slate-100 text-slate-700 capitalize">
                      {viewingSalesman.role}
                    </span>
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                    <span className="flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" />
                      {viewingSalesman.phone}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Mail className="w-3 h-3 text-slate-400" />
                      {viewingSalesman.email}
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setViewingSalesman(null)}
                className="text-slate-400 hover:text-slate-600 p-2 hover:bg-slate-100 rounded-xl transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Salesman Quick Performance Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Total Sales</div>
                <div className="text-lg font-extrabold text-emerald-600 mt-1">
                  {formatCurrency(viewingSalesman.performance?.totalSalesAmount ?? 0)}
                </div>
              </div>
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Customers Handled</div>
                <div className="text-lg font-extrabold text-indigo-600 mt-1">
                  {viewingSalesman.performance?.customersHandled ?? 0}
                </div>
              </div>
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Average Ticket</div>
                <div className="text-lg font-extrabold text-slate-800 mt-1">
                  {formatCurrency(viewingSalesman.performance?.avgBillAmount ?? 0)}
                </div>
              </div>
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Today's Sales</div>
                <div className="text-lg font-extrabold text-slate-800 mt-1">
                  {formatCurrency(viewingSalesman.performance?.todaySalesAmount ?? 0)}
                </div>
              </div>
            </div>

            {/* Customer Bills / Receipts List */}
            <div className="flex-1 overflow-y-auto">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-slate-400" />
                  Recent Customer Receipts Handled ({salesmanBills.length})
                </h4>
              </div>

              {loadingBills ? (
                <div className="py-12 text-center text-slate-500 text-sm">
                  <div className="w-6 h-6 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  Loading customer receipts...
                </div>
              ) : salesmanBills.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  No sales or customer receipts found for this salesman yet.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead className="bg-slate-50 border-b border-slate-200 font-bold uppercase text-slate-500 text-[11px]">
                      <tr>
                        <th className="px-4 py-3">Receipt / Invoice</th>
                        <th className="px-4 py-3">Date & Time</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Items</th>
                        <th className="px-4 py-3">Payment</th>
                        <th className="px-4 py-3">Total Amount</th>
                        <th className="px-4 py-3 text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {salesmanBills.map((bill) => (
                        <tr key={bill._id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-4 py-3 font-mono font-bold text-slate-800">
                            {bill.invoiceNo}
                          </td>
                          <td className="px-4 py-3 text-slate-500">
                            {formatDateTime(bill.createdAt)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-800">
                              {bill.customerName || 'Walk-in Customer'}
                            </div>
                            {bill.customerPhone && (
                              <div className="text-[10px] text-slate-400">{bill.customerPhone}</div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {bill.items?.length || 0} items
                          </td>
                          <td className="px-4 py-3">
                            <span className="uppercase font-bold text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                              {bill.paymentMethod}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-bold text-emerald-700 text-xs">
                            {formatCurrency(bill.total)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => setSelectedReceiptSale(bill)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold transition-colors"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Reprint</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="pt-4 border-t border-slate-100 mt-4 flex justify-end">
              <button
                onClick={() => setViewingSalesman(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: Add New Salesman */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-lg font-bold text-slate-900">Add New Salesman</h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleAddSalesman} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={addForm.name}
                  onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                  placeholder="e.g. Rahim Ahmed"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Phone Number</label>
                <input
                  type="text"
                  required
                  value={addForm.phone}
                  onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                  placeholder="e.g. 01711223344"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Email / Login ID</label>
                <input
                  type="text"
                  required
                  value={addForm.email}
                  onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                  placeholder="e.g. rahim@counter1.com"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Initial Password</label>
                <input
                  type="password"
                  required
                  value={addForm.password}
                  onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                  placeholder="Min 6 characters"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? 'Creating...' : 'Create Salesman'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: Edit Salesman Details */}
      {/* ========================================================================= */}
      {editingSalesman && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-lg font-bold text-slate-900">Edit Salesman Info</h3>
              <button onClick={() => setEditingSalesman(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleEditSalesman} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Phone Number</label>
                <input
                  type="text"
                  required
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSalesman(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: Reset Password */}
      {/* ========================================================================= */}
      {passwordModalSalesman && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2 text-amber-600">
                <Lock className="w-5 h-5" />
                <h3 className="text-lg font-bold text-slate-900">Reset Password</h3>
              </div>
              <button onClick={() => setPasswordModalSalesman(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 mb-4">
              Set a new login password for <strong>{passwordModalSalesman.name}</strong> ({passwordModalSalesman.email}).
            </p>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalSalesman(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: Reprint Receipt Modal */}
      {/* ========================================================================= */}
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
