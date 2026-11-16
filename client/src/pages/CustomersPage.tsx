import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { CustomerDto, MembershipTier, SaleDto } from '@shopsphere/shared';
import { PrintReceiptModal } from '../components/PrintReceiptModal';
import {
  Users,
  Search,
  Plus,
  Star,
  Award,
  DollarSign,
  Phone,
  Mail,
  MapPin,
  FileText,
  Calendar,
  ShoppingBag,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  Eye,
  Sparkles,
  ArrowRight,
  TrendingUp,
  User,
  UserPlus,
  Clock,
  Copy,
  Printer,
  Check,
} from 'lucide-react';

export const CustomersPage: React.FC = () => {
  const { isOwner } = useAuth();
  const { toast } = useToast();
  const { t, formatCurrency, formatNumber } = useLanguage();

  const [customers, setCustomers] = useState<CustomerDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTier, setSelectedTier] = useState<string>('all');

  // Customer Create / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerDto | null>(null);
  const [formName, setFormName] = useState<string>('');
  const [formPhone, setFormPhone] = useState<string>('');
  const [formEmail, setFormEmail] = useState<string>('');
  const [formAddress, setFormAddress] = useState<string>('');
  const [formNotes, setFormNotes] = useState<string>('');
  const [formSubmitting, setFormSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Customer Details & History Drawer / Modal
  const [selectedCustomer, setSelectedCustomer] = useState<(CustomerDto & { recentSales?: SaleDto[] }) | null>(null);
  const [loadingDetails, setLoadingDetails] = useState<boolean>(false);

  // Receipt Modal for past sales
  const [viewingReceipt, setViewingReceipt] = useState<SaleDto | null>(null);

  // Delete state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/customers', {
        params: {
          search: searchQuery.trim() || undefined,
          tier: selectedTier !== 'all' ? selectedTier : undefined,
          limit: 100,
        },
      });
      setCustomers(res.data.data || []);
    } catch (err: any) {
      console.error('Failed to load customers', err);
      toast.error(err.response?.data?.message || 'Failed to fetch customers', 'Error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCustomers();
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedTier]);

  // Overall Statistics
  const stats = useMemo(() => {
    const totalCount = customers.length;
    const totalPoints = customers.reduce((sum, c) => sum + (c.points || 0), 0);
    const totalSpent = customers.reduce((sum, c) => sum + (c.totalSpent || 0), 0);
    const totalVisits = customers.reduce((sum, c) => sum + (c.visitCount || 0), 0);
    return { totalCount, totalPoints, totalSpent, totalVisits };
  }, [customers]);

  const handleOpenCreateModal = () => {
    setEditingCustomer(null);
    setFormName('');
    setFormPhone('');
    setFormEmail('');
    setFormAddress('');
    setFormNotes('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (c: CustomerDto) => {
    setEditingCustomer(c);
    setFormName(c.name);
    setFormPhone(c.phone);
    setFormEmail(c.email || '');
    setFormAddress(c.address || '');
    setFormNotes(c.notes || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formPhone.trim()) {
      setFormError('Name and phone number are required.');
      return;
    }

    try {
      setFormSubmitting(true);
      setFormError(null);

      const payload = {
        name: formName.trim(),
        phone: formPhone.trim(),
        email: formEmail.trim() || undefined,
        address: formAddress.trim() || undefined,
        notes: formNotes.trim() || undefined,
      };

      if (editingCustomer) {
        await api.put(`/customers/${editingCustomer._id}`, payload);
        toast.success(`Customer ${payload.name} updated successfully!`, 'Profile Updated');
      } else {
        await api.post('/customers', payload);
        toast.success(`Customer ${payload.name} created successfully!`, 'Profile Created');
      }

      setIsModalOpen(false);
      fetchCustomers();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to save customer profile.';
      setFormError(msg);
      toast.error(msg, 'Error');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDeleteCustomer = async (id: string, name: string) => {
    if (!window.confirm(`${t.customers.deleteConfirm} (${name})`)) return;

    try {
      setDeletingId(id);
      await api.delete(`/customers/${id}`);
      toast.success(`Customer ${name} deleted successfully`, 'Deleted');
      fetchCustomers();
      if (selectedCustomer?._id === id) {
        setSelectedCustomer(null);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete customer', 'Error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleViewCustomerDetails = async (id: string) => {
    try {
      setLoadingDetails(true);
      const res = await api.get(`/customers/${id}`);
      setSelectedCustomer(res.data.data);
    } catch (err: any) {
      toast.error('Failed to load customer details', 'Error');
    } finally {
      setLoadingDetails(false);
    }
  };

  const getTierBadge = (tier: MembershipTier) => {
    switch (tier) {
      case 'platinum':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-purple-100 text-purple-800 border border-purple-200">
            <Sparkles className="w-3 h-3 text-purple-600" />
            <span>{t.customers.platinum}</span>
          </span>
        );
      case 'gold':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-100 text-amber-800 border border-amber-300">
            <Award className="w-3 h-3 text-amber-600" />
            <span>{t.customers.gold}</span>
          </span>
        );
      case 'silver':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-slate-200 text-slate-800 border border-slate-300">
            <Award className="w-3 h-3 text-slate-600" />
            <span>{t.customers.silver}</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <span>{t.customers.regular}</span>
          </span>
        );
    }
  };

  const getTierInfo = (tier: MembershipTier, totalSpent: number) => {
    if (tier === 'platinum') {
      return {
        current: 'Platinum VIP',
        nextTier: null,
        needed: 0,
        progress: 100,
      };
    }
    if (tier === 'gold') {
      const target = 50000;
      const needed = Math.max(0, target - totalSpent);
      const progress = Math.min(100, Math.round(((totalSpent - 20000) / 30000) * 100));
      return {
        current: 'Gold Member',
        nextTier: 'Platinum VIP (৳50,000)',
        needed,
        progress: Math.max(5, progress),
      };
    }
    if (tier === 'silver') {
      const target = 20000;
      const needed = Math.max(0, target - totalSpent);
      const progress = Math.min(100, Math.round(((totalSpent - 5000) / 15000) * 100));
      return {
        current: 'Silver Member',
        nextTier: 'Gold Member (৳20,000)',
        needed,
        progress: Math.max(5, progress),
      };
    }
    // Regular
    const target = 5000;
    const needed = Math.max(0, target - totalSpent);
    const progress = Math.min(100, Math.round((totalSpent / target) * 100));
    return {
      current: 'Regular Member',
      nextTier: 'Silver Member (৳5,000)',
      needed,
      progress: Math.max(3, progress),
    };
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {t.customers.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                {t.customers.subtitle}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.customers.addNewCustomer}</span>
          </button>
        </div>
      </div>

      {/* Loyalty Policy Banner */}
      <div className="bg-gradient-to-r from-purple-700 via-indigo-600 to-emerald-600 rounded-2xl p-4 sm:p-5 text-white shadow-md flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
            <Star className="w-6 h-6 text-amber-300 fill-amber-300" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black tracking-tight flex items-center gap-2">
              <span>{t.customers.earnRuleText}</span>
            </h3>
            <p className="text-xs text-purple-100 font-medium mt-0.5">
              {t.customers.onePointEquals}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/20 text-xs font-bold shrink-0">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>100 ৳ = 1 pt = 1 ৳ Discount</span>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-slate-400 block truncate">
              {t.customers.totalCustomers}
            </span>
            <span className="text-lg sm:text-xl font-black text-slate-800">
              {formatNumber(stats.totalCount)}
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-slate-400 block truncate">
              {t.customers.totalPointsBalance}
            </span>
            <span className="text-lg sm:text-xl font-black text-amber-700">
              {formatNumber(stats.totalPoints)} <span className="text-xs font-bold text-slate-500">pts</span>
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-slate-400 block truncate">
              {t.customers.totalCustomerSpend}
            </span>
            <span className="text-lg sm:text-xl font-black text-emerald-800">
              {formatCurrency(stats.totalSpent)}
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-slate-400 block truncate">
              Total Invoices Billed
            </span>
            <span className="text-lg sm:text-xl font-black text-purple-800">
              {formatNumber(stats.totalVisits)}
            </span>
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.customers.searchPlaceholder}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Tier Filter Tabs */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl w-full sm:w-auto overflow-x-auto text-xs font-bold text-slate-600">
          {[
            { id: 'all', label: t.common.all },
            { id: 'regular', label: t.customers.regular },
            { id: 'silver', label: t.customers.silver },
            { id: 'gold', label: t.customers.gold },
            { id: 'platinum', label: t.customers.platinum },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedTier(tab.id)}
              className={`px-3 py-1.5 rounded-lg transition-all capitalize whitespace-nowrap ${
                selectedTier === tab.id
                  ? 'bg-white text-purple-700 shadow-xs font-black'
                  : 'hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Directory Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm text-slate-700">
            <thead className="bg-slate-50/80 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4 sm:px-6">{t.common.name} & {t.common.phone}</th>
                <th className="py-3.5 px-4">{t.customers.tier}</th>
                <th className="py-3.5 px-4 text-center">{t.customers.points}</th>
                <th className="py-3.5 px-4 text-right">{t.customers.totalSpent}</th>
                <th className="py-3.5 px-4 text-center">{t.customers.visitCount}</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <div className="inline-flex items-center gap-2 font-semibold">
                      <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
                      <span>{t.common.loading}</span>
                    </div>
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Users className="w-8 h-8 text-slate-300" />
                      <p className="font-bold text-slate-600">{t.customers.noCustomers}</p>
                      <button
                        type="button"
                        onClick={handleOpenCreateModal}
                        className="text-xs text-emerald-600 font-bold hover:underline"
                      >
                        + {t.customers.addNewCustomer}
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-sm shrink-0">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-extrabold text-slate-900 truncate flex items-center gap-1.5">
                            <span>{c.name}</span>
                          </p>
                          <div className="text-slate-500 text-xs flex items-center gap-1 font-mono">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{c.phone}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {getTierBadge(c.tier)}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-900 border border-amber-200/80 px-2.5 py-1 rounded-xl font-black text-xs">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        <span>{formatNumber(c.points || 0)}</span>
                        <span className="text-[10px] text-amber-600 font-semibold">(=৳{c.points || 0})</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right font-extrabold text-slate-900">
                      {formatCurrency(c.totalSpent || 0)}
                    </td>

                    <td className="py-3 px-4 text-center text-slate-700 font-bold">
                      {formatNumber(c.visitCount || 0)}
                    </td>

                    <td className="py-3 px-4 sm:px-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleViewCustomerDetails(c._id)}
                          className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                          title={t.customers.customerDetails}
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(c)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title={t.customers.editCustomer}
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>

                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomer(c._id, c.name)}
                            disabled={deletingId === c._id}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-50"
                            title={t.customers.deleteCustomer}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: ADD / EDIT CUSTOMER PROFILE                                      */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden my-8">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-white border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-xs ${
                  editingCustomer ? 'bg-purple-100 text-purple-700' : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {editingCustomer ? <Edit2 className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-black text-lg text-slate-900 tracking-tight">
                    {editingCustomer ? t.customers.editCustomer : t.customers.addNewCustomer}
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    {editingCustomer ? 'Update customer contact info and remarks' : 'Register customer profile for POS loyalty points'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* If Editing: Current Loyalty Standing Banner */}
            {editingCustomer && (
              <div className="bg-slate-50 px-6 py-3 border-b border-slate-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-700">Loyalty Status:</span>
                  <div className="inline-flex items-center gap-1 bg-amber-50 text-amber-900 border border-amber-200/80 px-2 py-0.5 rounded-lg font-black text-xs">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    <span>{formatNumber(editingCustomer.points || 0)} pts</span>
                    <span className="text-[10px] text-amber-700">(= ৳{editingCustomer.points || 0})</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 font-medium">Tier:</span>
                  {getTierBadge(editingCustomer.tier)}
                </div>
              </div>
            )}

            <form onSubmit={handleSaveCustomer} className="p-6 space-y-4">
              {formError && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-semibold flex items-center gap-2">
                  <X className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Customer Full Name */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  {t.common.name} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Abir Hossen"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 focus:bg-white transition-all"
                  />
                </div>
              </div>

              {/* Customer Mobile Phone */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  {t.common.phone} <span className="text-rose-500">*</span>
                  <span className="text-[11px] font-normal text-slate-400 ml-1.5">
                    (Primary lookup key for POS loyalty points)
                  </span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="e.g. 017XXXXXXXX"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 focus:bg-white transition-all font-mono"
                  />
                </div>
              </div>

              {/* Two Column Grid: Email & Address */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    {t.common.email} <span className="text-[10px] text-slate-400 font-normal">({t.common.optional})</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      placeholder="e.g. abir@example.com"
                      className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    {t.common.address} <span className="text-[10px] text-slate-400 font-normal">({t.common.optional})</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={formAddress}
                      onChange={(e) => setFormAddress(e.target.value)}
                      placeholder="e.g. Mirpur, Dhaka"
                      className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 focus:bg-white transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Internal Notes */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                  {t.customers.notes} <span className="text-[10px] text-slate-400 font-normal">({t.common.optional})</span>
                </label>
                <div className="relative">
                  <FileText className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <textarea
                    rows={2}
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder="Special preferences, VIP remarks, delivery instructions..."
                    className="w-full pl-10 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 focus:bg-white transition-all"
                  />
                </div>
              </div>

              {/* Modal Actions */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-5 py-2.5 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-extrabold shadow-md shadow-purple-700/20 disabled:opacity-50 flex items-center gap-2 transition-all cursor-pointer"
                >
                  {formSubmitting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>{t.common.loading}</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{editingCustomer ? t.common.saveChanges : t.customers.saveCustomer}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: CUSTOMER DETAILS & RECENT PURCHASES (UPGRADED)                  */}
      {/* ========================================================================= */}
      {selectedCustomer && (() => {
        const tierInfo = getTierInfo(selectedCustomer.tier, selectedCustomer.totalSpent);
        const avgBasket = selectedCustomer.visitCount ? selectedCustomer.totalSpent / selectedCustomer.visitCount : 0;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] shadow-2xl border border-slate-100 flex flex-col overflow-hidden my-6">
              {/* Header */}
              <div className="p-5 sm:p-6 bg-slate-50 border-b border-slate-200/80 flex items-start justify-between shrink-0">
                <div className="flex items-center gap-3.5">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl text-white shadow-md ${
                    selectedCustomer.tier === 'platinum'
                      ? 'bg-gradient-to-tr from-purple-700 via-indigo-600 to-pink-500 shadow-purple-500/20'
                      : selectedCustomer.tier === 'gold'
                      ? 'bg-gradient-to-tr from-amber-600 to-yellow-500 shadow-amber-500/20'
                      : selectedCustomer.tier === 'silver'
                      ? 'bg-gradient-to-tr from-slate-600 to-slate-400'
                      : 'bg-gradient-to-tr from-emerald-600 to-teal-500 shadow-emerald-500/20'
                  }`}>
                    {selectedCustomer.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-black text-lg sm:text-xl text-slate-900 tracking-tight">
                        {selectedCustomer.name}
                      </h3>
                      {getTierBadge(selectedCustomer.tier)}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1 font-medium flex-wrap">
                      <span className="font-mono flex items-center gap-1 bg-white px-2 py-0.5 rounded-md border border-slate-200/80">
                        <Phone className="w-3 h-3 text-emerald-600" />
                        <span>{selectedCustomer.phone}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(selectedCustomer.phone);
                            toast.success('Phone number copied to clipboard!', 'Copied');
                          }}
                          className="p-0.5 hover:text-slate-800 text-slate-400 transition-colors ml-1"
                          title="Copy Phone"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-slate-400">
                        <Clock className="w-3 h-3" />
                        <span>Registered {new Date(selectedCustomer.createdAt).toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const c = selectedCustomer;
                      setSelectedCustomer(null);
                      handleOpenEditModal(c);
                    }}
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    title="Edit Profile"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-purple-600" />
                    <span>{t.common.edit}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCustomer(null)}
                    className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-white transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Scrollable Body */}
              <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
                {/* Loyalty Standing & Tier Progress Card */}
                <div className="bg-gradient-to-r from-purple-800 via-indigo-700 to-emerald-700 rounded-2xl p-4 sm:p-5 text-white shadow-md space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0">
                        <Star className="w-6 h-6 fill-amber-300 text-amber-300" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold text-purple-200 uppercase tracking-wider block">
                          {t.customers.points} Balance
                        </span>
                        <div className="text-2xl font-black flex items-center gap-2 flex-wrap">
                          <span>{formatNumber(selectedCustomer.points)} Points</span>
                          <span className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded-lg border border-white/30 text-amber-200">
                            = {formatCurrency(selectedCustomer.points)} Instant POS Discount
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className="text-[10px] text-purple-200 font-bold uppercase tracking-wider block">
                        Membership Status
                      </span>
                      <span className="font-black text-sm capitalize text-amber-300 flex items-center sm:justify-end gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{tierInfo.current}</span>
                      </span>
                    </div>
                  </div>

                  {/* Progress bar towards next tier */}
                  {tierInfo.nextTier && (
                    <div className="pt-2 border-t border-white/15 space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold text-purple-100 flex-wrap gap-1">
                        <span>Next Milestone: <strong className="text-white">{tierInfo.nextTier}</strong></span>
                        <span>Spend <strong>{formatCurrency(tierInfo.needed)}</strong> more</span>
                      </div>
                      <div className="w-full bg-white/20 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-amber-300 h-full rounded-full transition-all duration-500"
                          style={{ width: `${tierInfo.progress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 4 KPI Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      {t.customers.points}
                    </span>
                    <span className="text-lg font-black text-amber-700 mt-0.5 flex items-center gap-1">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                      <span>{formatNumber(selectedCustomer.points)}</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
                      Redeemable at counter
                    </span>
                  </div>

                  <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      {t.customers.totalSpent}
                    </span>
                    <span className="text-lg font-black text-emerald-800 mt-0.5 block">
                      {formatCurrency(selectedCustomer.totalSpent)}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
                      Gross lifetime spend
                    </span>
                  </div>

                  <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      {t.customers.visitCount}
                    </span>
                    <span className="text-lg font-black text-purple-800 mt-0.5 block">
                      {formatNumber(selectedCustomer.visitCount)}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
                      Completed Bills
                    </span>
                  </div>

                  <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Avg Basket
                    </span>
                    <span className="text-lg font-black text-slate-800 mt-0.5 block">
                      {formatCurrency(avgBasket)}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
                      Average per bill
                    </span>
                  </div>
                </div>

                {/* Customer Contact & Notes Card */}
                <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 space-y-3">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-purple-600" />
                    <span>Customer Contact & Information</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="flex items-start gap-2 bg-white p-2.5 rounded-xl border border-slate-200/60">
                      <Phone className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[10px] text-slate-400 font-bold block">Mobile Phone</span>
                        <span className="font-mono font-bold text-slate-800">{selectedCustomer.phone}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 bg-white p-2.5 rounded-xl border border-slate-200/60">
                      <Mail className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[10px] text-slate-400 font-bold block">Email Address</span>
                        <span className="font-semibold text-slate-800 truncate block">
                          {selectedCustomer.email || <span className="text-slate-400 italic font-normal">Not provided</span>}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 bg-white p-2.5 rounded-xl border border-slate-200/60 sm:col-span-2">
                      <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[10px] text-slate-400 font-bold block">Store / Delivery Address</span>
                        <span className="font-medium text-slate-800">
                          {selectedCustomer.address || <span className="text-slate-400 italic font-normal">No address recorded</span>}
                        </span>
                      </div>
                    </div>

                    {selectedCustomer.notes && (
                      <div className="flex items-start gap-2 bg-white p-2.5 rounded-xl border border-slate-200/60 sm:col-span-2">
                        <FileText className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <span className="text-[10px] text-slate-400 font-bold block">Internal Remarks & Notes</span>
                          <span className="font-medium text-slate-700 italic">
                            "{selectedCustomer.notes}"
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Purchase Invoices & Receipt History */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-black text-xs sm:text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4 text-emerald-600" />
                      <span>{t.customers.recentPurchases}</span>
                    </h4>
                    <span className="text-xs text-slate-400 font-bold">
                      {selectedCustomer.recentSales?.length || 0} recent transactions
                    </span>
                  </div>

                  {(!selectedCustomer.recentSales || selectedCustomer.recentSales.length === 0) ? (
                    <div className="text-center p-8 bg-slate-50 border border-slate-200/60 rounded-2xl text-slate-400 text-xs space-y-1.5">
                      <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="font-bold text-slate-600">No purchase records found yet</p>
                      <p className="text-[11px]">When this customer shops at the POS counter, their sales invoices and loyalty points will appear here.</p>
                    </div>
                  ) : (
                    <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 bg-white">
                      {selectedCustomer.recentSales.map((sale) => (
                        <div
                          key={sale._id}
                          className="p-3.5 hover:bg-slate-50 flex items-center justify-between gap-3 text-xs transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono font-black text-slate-900 text-xs">
                                {sale.invoiceNo}
                              </span>
                              <span className={`text-[10px] px-2 py-0.5 rounded-md font-extrabold uppercase border ${
                                sale.paymentMethod === 'cash'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : sale.paymentMethod === 'card'
                                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                                  : sale.paymentMethod === 'bkash'
                                  ? 'bg-pink-50 text-pink-800 border-pink-200'
                                  : 'bg-orange-50 text-orange-800 border-orange-200'
                              }`}>
                                {sale.paymentMethod}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                              <span>
                                {new Date(sale.createdAt).toLocaleDateString([], {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                              <span>•</span>
                              <span>{sale.items.length} items</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-3 sm:gap-4 shrink-0 text-right">
                            <div>
                              <span className="font-black text-sm text-slate-900 block">
                                {formatCurrency(sale.total)}
                              </span>
                              {(sale.pointsEarned || sale.pointsRedeemed) ? (
                                <div className="text-[10px] flex items-center gap-1.5 justify-end font-extrabold mt-0.5">
                                  {sale.pointsEarned ? (
                                    <span className="text-emerald-700 bg-emerald-50 px-1 rounded">+{sale.pointsEarned} pts</span>
                                  ) : null}
                                  {sale.pointsRedeemed ? (
                                    <span className="text-purple-700 bg-purple-50 px-1 rounded">-{sale.pointsRedeemed} pts</span>
                                  ) : null}
                                </div>
                              ) : null}
                            </div>

                            <button
                              type="button"
                              onClick={() => setViewingReceipt(sale)}
                              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                              title="View / Print Receipt"
                            >
                              <Printer className="w-3.5 h-3.5 text-slate-600" />
                              <span className="hidden sm:inline">Receipt</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
                <span className="text-xs text-slate-400 font-medium">
                  Customer ID: <span className="font-mono">{selectedCustomer._id}</span>
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const c = selectedCustomer;
                      setSelectedCustomer(null);
                      handleOpenEditModal(c);
                    }}
                    className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl text-xs transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>{t.customers.editCustomer}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCustomer(null)}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    {t.common.close}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Printable Receipt Modal */}
      {viewingReceipt && (
        <PrintReceiptModal
          sale={viewingReceipt}
          onClose={() => setViewingReceipt(null)}
          onNewSale={() => setViewingReceipt(null)}
        />
      )}
    </div>
  );
};
