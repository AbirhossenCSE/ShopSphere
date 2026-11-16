import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { 
  ProductDto, 
  CategoryDto, 
  StockMovementDto, 
  ProductUnit,
  RestockRequestDto
} from '@shopsphere/shared';
import { useLanguage } from '../context/LanguageContext';
import { RestockRequestModal } from '../components/RestockRequestModal';
import { DirectRestockModal } from '../components/DirectRestockModal';
import { ClearanceDiscountModal } from '../components/ClearanceDiscountModal';
import { 
  Boxes, 
  Plus, 
  Search, 
  AlertTriangle, 
  Tag, 
  Edit2, 
  SlidersHorizontal, 
  History, 
  CheckCircle2, 
  X, 
  AlertCircle,
  PackageCheck,
  PackageX,
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  Truck,
  RotateCcw,
  ClipboardList,
  PackagePlus,
  Flame,
  Clock,
  Send,
  Eye,
  Check,
  XCircle,
  User,
  ShoppingBag
} from 'lucide-react';

export const ProductsPage: React.FC = () => {
  const { isOwner } = useAuth();
  const { toast } = useToast();
  const { t, formatCurrency, formatNumber } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Sync active tab & category filter with URL search params from Sidebar
  const activeTab = (searchParams.get('tab') as 'catalog' | 'low-stock' | 'movements' | 'requests' | 'expiry') || 'catalog';
  const selectedCategory = searchParams.get('category') || '';

  const handleCategoryChange = (catId: string) => {
    const params: any = { tab: 'catalog' };
    if (catId) params.category = catId;
    setSearchParams(params);
    setPage(1);
  };

  // Product Catalog State
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [stockStatus, setStockStatus] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [expiryFilter, setExpiryFilter] = useState<'all' | 'expired' | 'within_7_days' | 'within_15_days' | 'within_30_days' | 'clearance'>('all');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalProducts, setTotalProducts] = useState<number>(0);

  // Expiry Tab State
  const [expiryData, setExpiryData] = useState<any | null>(null);
  const [expiryLoading, setExpiryLoading] = useState<boolean>(false);
  const [expiryTabWindow, setExpiryTabWindow] = useState<'all' | 'expired' | '7' | '15' | '30' | 'clearance'>('all');
  const [selectedClearanceItem, setSelectedClearanceItem] = useState<any | null>(null);

  // Restock Requests State
  const [requests, setRequests] = useState<RestockRequestDto[]>([]);
  const [requestsLoading, setRequestsLoading] = useState<boolean>(false);
  const [requestsSummary, setRequestsSummary] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    fulfilled: 0,
  });
  const [requestStatusFilter, setRequestStatusFilter] = useState<string>('all');
  const [requestPriorityFilter, setRequestPriorityFilter] = useState<string>('all');

  // Restock Request Modals State
  const [isRestockModalOpen, setIsRestockModalOpen] = useState<boolean>(false);
  const [requestingProduct, setRequestingProduct] = useState<ProductDto | null>(null);
  const [isDirectRestockModalOpen, setIsDirectRestockModalOpen] = useState<boolean>(false);
  const [directRestockRequest, setDirectRestockRequest] = useState<RestockRequestDto | null>(null);

  // Low Stock Alerts State
  const [lowStockData, setLowStockData] = useState<{
    outOfStock: any[];
    lowStock: any[];
    totalAlerts: number;
    outOfStockCount: number;
    lowStockCount: number;
  }>({ outOfStock: [], lowStock: [], totalAlerts: 0, outOfStockCount: 0, lowStockCount: 0 });
  const [lowStockLoading, setLowStockLoading] = useState<boolean>(false);

  // Stock Movement Ledger State
  const [movements, setMovements] = useState<StockMovementDto[]>([]);
  const [movementsLoading, setMovementsLoading] = useState<boolean>(false);

  // Modals State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [adjustingProduct, setAdjustingProduct] = useState<ProductDto | null>(null);

  // Form States
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    description: '',
  });

  const [adjustForm, setAdjustForm] = useState<{
    direction: 'add' | 'deduct';
    quantity: number;
    reason: string;
  }>({
    direction: 'deduct',
    quantity: 1,
    reason: '',
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Fetch Categories
  const fetchCategories = async () => {
    try {
      const res = await api.get<{ success: boolean; data: CategoryDto[] }>('/categories');
      setCategories(res.data.data);
    } catch (err) {
      console.error('Failed to fetch categories', err);
    }
  };

  // Fetch Products Catalog
  const fetchProducts = async (pageNum: number = 1) => {
    try {
      setLoading(true);
      const params: any = { page: pageNum, limit: 12 };
      if (searchQuery.trim()) params.q = searchQuery.trim();
      if (selectedCategory) params.category = selectedCategory;
      if (stockStatus !== 'all') params.stockStatus = stockStatus;
      if (expiryFilter !== 'all') params.expiryStatus = expiryFilter;

      const res = await api.get('/products', { params });
      setProducts(res.data.data.items);
      setPage(res.data.data.pagination.page);
      setTotalPages(res.data.data.pagination.totalPages);
      setTotalProducts(res.data.data.pagination.total);
    } catch (err) {
      console.error('Failed to load products', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Low Stock Alerts
  const fetchLowStock = async () => {
    try {
      setLowStockLoading(true);
      const res = await api.get('/inventory/low-stock');
      setLowStockData(res.data.data);
    } catch (err) {
      console.error('Failed to load low stock alerts', err);
    } finally {
      setLowStockLoading(false);
    }
  };

  // Fetch Stock Movements (Ledger)
  const fetchMovements = async () => {
    try {
      setMovementsLoading(true);
      const res = await api.get('/inventory/movements', { params: { limit: 25 } });
      setMovements(res.data.data.items);
    } catch (err) {
      console.error('Failed to load stock movements', err);
    } finally {
      setMovementsLoading(false);
    }
  };

  // Fetch Restock Requests
  const fetchRequests = async () => {
    try {
      setRequestsLoading(true);
      const params: any = {};
      if (requestStatusFilter !== 'all') params.status = requestStatusFilter;
      if (requestPriorityFilter !== 'all') params.priority = requestPriorityFilter;

      const res = await api.get('/restock-requests', { params });
      setRequests(res.data.data || []);
      if (res.data.summary) {
        setRequestsSummary(res.data.summary);
      }
    } catch (err) {
      console.error('Failed to load restock requests', err);
    } finally {
      setRequestsLoading(false);
    }
  };

  // Owner Approve Restock Request
  const handleApproveRequest = async (reqItem: RestockRequestDto) => {
    try {
      await api.patch(`/restock-requests/${reqItem._id}/review`, {
        status: 'approved',
        ownerNotes: 'Approved by owner for store restocking',
      });
      toast.success(`Restock request for "${reqItem.product.name}" approved!`, 'Request Approved');
      fetchRequests();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to approve restock request');
    }
  };

  // Owner Reject Restock Request
  const handleRejectRequest = async (reqItem: RestockRequestDto) => {
    const reasonPrompt = window.prompt(
      `Please provide a note/reason for rejecting "${reqItem.product.name}":`,
      'Alternative brand in stock'
    );
    if (reasonPrompt === null) return;

    try {
      await api.patch(`/restock-requests/${reqItem._id}/review`, {
        status: 'rejected',
        ownerNotes: reasonPrompt.trim() || 'Rejected by shop owner',
      });
      toast.info(`Restock request for "${reqItem.product.name}" marked as rejected.`, 'Request Rejected');
      fetchRequests();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to reject restock request');
    }
  };

  // Fetch Expiry Alerts
  const fetchExpiryAlerts = async () => {
    try {
      setExpiryLoading(true);
      const res = await api.get('/products/expiry/alerts?window=all');
      setExpiryData(res.data.data);
    } catch (err) {
      console.error('Failed to load expiry alerts', err);
    } finally {
      setExpiryLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
    fetchLowStock();
    fetchRequests();
    fetchExpiryAlerts();
  }, []);

  useEffect(() => {
    if (activeTab === 'catalog') {
      fetchProducts(page);
    } else if (activeTab === 'requests') {
      fetchRequests();
    } else if (activeTab === 'low-stock') {
      fetchLowStock();
    } else if (activeTab === 'movements') {
      fetchMovements();
    } else if (activeTab === 'expiry') {
      fetchExpiryAlerts();
    }
  }, [activeTab, selectedCategory, stockStatus, expiryFilter, requestStatusFilter, requestPriorityFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProducts(1);
  };

  // Create Category
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setActionLoading(true);

    try {
      await api.post('/categories', categoryForm);
      toast.success(`Category "${categoryForm.name}" created!`);
      setIsCategoryModalOpen(false);
      setCategoryForm({ name: '', description: '' });
      fetchCategories();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to create category';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  // Manual Stock Adjustment
  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingProduct) return;
    setFormError(null);
    setActionLoading(true);

    try {
      const delta = adjustForm.direction === 'add' ? adjustForm.quantity : -adjustForm.quantity;
      await api.post('/inventory/adjust', {
        productId: adjustingProduct._id,
        qtyChange: delta,
        reason: adjustForm.reason,
      });

      toast.success(`Stock adjusted for ${adjustingProduct.name}!`);
      setAdjustingProduct(null);
      setAdjustForm({ direction: 'deduct', quantity: 1, reason: '' });
      fetchProducts(page);
      fetchLowStock();
      if (activeTab === 'low-stock') fetchLowStock();
      if (activeTab === 'movements') fetchMovements();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to adjust stock';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  // Active Category Name (if selected via sidebar sub-menu)
  const activeCategoryObj = categories.find((c) => c._id === selectedCategory);

  // Dynamic header based on active tab
  const getHeaderInfo = () => {
    if (activeTab === 'requests') {
      return {
        title: 'Restock Requests',
        subtitle: 'Salesman inventory replenishment demands, owner purchase reviews, and stock updates',
        icon: <ClipboardList className="w-6 h-6 text-emerald-600" />,
        iconBg: 'bg-emerald-50 text-emerald-600',
      };
    }
    if (activeTab === 'low-stock') {
      return {
        title: 'Low Stock Alerts',
        subtitle: 'Products at or below reorder threshold with suggested replenishment quantities',
        icon: <AlertTriangle className="w-6 h-6 text-amber-600" />,
        iconBg: 'bg-amber-50 text-amber-600',
      };
    }
    if (activeTab === 'movements') {
      return {
        title: 'Stock Movement Ledger',
        subtitle: 'Immutable audit trail of all inventory counter sales, additions, and damage adjustments',
        icon: <History className="w-6 h-6 text-blue-600" />,
        iconBg: 'bg-blue-50 text-blue-600',
      };
    }
    if (activeTab === 'expiry') {
      return {
        title: t.expiry.title,
        subtitle: t.expiry.subtitle,
        icon: <Clock className="w-6 h-6 text-rose-600" />,
        iconBg: 'bg-rose-50 text-rose-600',
      };
    }
    return {
      title: activeCategoryObj ? `Products: ${activeCategoryObj.name}` : 'Products & Inventory',
      subtitle: activeCategoryObj 
        ? `Browsing items in "${activeCategoryObj.name}" category`
        : 'Live stock tracking, retail pricing, and catalog search',
      icon: <Boxes className="w-6 h-6 text-emerald-600" />,
      iconBg: 'bg-emerald-50 text-emerald-600',
    };
  };

  const headerInfo = getHeaderInfo();

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Dynamic Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-2xl ${headerInfo.iconBg} flex items-center justify-center font-bold shadow-sm`}>
              {headerInfo.icon}
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                {headerInfo.title}
              </h1>
              <p className="text-sm text-slate-500 font-medium">
                {headerInfo.subtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Action Header Buttons */}
        <div className="flex items-center gap-2.5">
          {activeTab === 'requests' && (
            <button
              type="button"
              onClick={() => {
                setRequestingProduct(null);
                setIsRestockModalOpen(true);
              }}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-sm shadow-md shadow-emerald-600/20 transition-all"
            >
              <PackagePlus className="w-4 h-4" />
              <span>+ New Restock Request</span>
            </button>
          )}

          {activeTab === 'catalog' && !isOwner && (
            <button
              type="button"
              onClick={() => {
                setRequestingProduct(null);
                setIsRestockModalOpen(true);
              }}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-sm shadow-md shadow-emerald-600/20 transition-all"
            >
              <PackagePlus className="w-4 h-4" />
              <span>+ Request Restock</span>
            </button>
          )}

          {isOwner && activeTab === 'catalog' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setIsCategoryModalOpen(true);
                }}
                className="flex items-center gap-2 bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 font-bold px-4 py-2.5 rounded-xl text-sm shadow-sm transition-all"
              >
                <FolderPlus className="w-4 h-4 text-slate-500" />
                <span>New Category</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/products/new')}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm shadow-md shadow-emerald-600/20 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Summary KPI Stat Cards (Matching SuppliersPage & Dashboard aesthetic) */}
      {activeTab === 'catalog' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Total Products
              </p>
              <h3 className="text-2xl font-black text-slate-900 mt-1">
                {totalProducts}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              <Boxes className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                Healthy Stock
              </p>
              <h3 className="text-2xl font-black text-emerald-700 mt-1">
                {Math.max(0, totalProducts - lowStockData.totalAlerts)}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <PackageCheck className="w-6 h-6" />
            </div>
          </div>

          <div
            onClick={() => {
              setStockStatus('low_stock');
              setPage(1);
            }}
            className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between cursor-pointer hover:border-amber-300 transition-all"
          >
            <div>
              <p className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                Low Stock Alerts
              </p>
              <h3 className="text-2xl font-black text-amber-700 mt-1">
                {lowStockData.lowStockCount}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>

          <div
            onClick={() => {
              setStockStatus('out_of_stock');
              setPage(1);
            }}
            className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between cursor-pointer hover:border-rose-300 transition-all"
          >
            <div>
              <p className="text-xs font-bold text-rose-600 uppercase tracking-wider">
                Out of Stock
              </p>
              <h3 className="text-2xl font-black text-rose-700 mt-1">
                {lowStockData.outOfStockCount}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <PackageX className="w-6 h-6" />
            </div>
          </div>
        </div>
      )}

      {/* Category Filter Active Indicator Banner */}
      {selectedCategory && activeTab === 'catalog' && (
        <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-emerald-600" />
            <span className="text-slate-600">Filtering by category:</span>
            <strong className="text-slate-900 font-bold">{activeCategoryObj?.name || 'Selected Category'}</strong>
          </div>
          <button
            onClick={() => handleCategoryChange('')}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-900 underline"
          >
            Clear Filter (Show All)
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: PRODUCT CATALOG                                                    */}
      {/* ========================================================================= */}
      {activeTab === 'catalog' && (
        <div className="space-y-6">
          {/* Filters & Search Toolbar (Single Unified Card) */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Search Input */}
            <form onSubmit={handleSearchSubmit} className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name or SKU / Barcode..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all placeholder:text-slate-400 text-slate-800"
              />
            </form>

            <div className="flex items-center gap-2.5 flex-wrap">
              {/* Category Dropdown */}
              <select
                value={selectedCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              >
                <option value="">All Categories ({categories.length})</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>

              {/* Expiry Status Dropdown */}
              <select
                value={expiryFilter}
                onChange={(e) => {
                  setExpiryFilter(e.target.value as any);
                  setPage(1);
                }}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-600"
              >
                <option value="all">📅 Expiry: All</option>
                <option value="within_7_days">⚠️ Expiring in 7 Days</option>
                <option value="within_15_days">⏳ Expiring in 15 Days</option>
                <option value="within_30_days">🗓️ Expiring in 30 Days</option>
                <option value="expired">❌ Already Expired</option>
                <option value="clearance">🔥 Clearance Sale Active</option>
              </select>

              {/* Stock Status Pills */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {[
                  { key: 'all', label: 'All' },
                  { key: 'in_stock', label: 'In Stock' },
                  { key: 'low_stock', label: 'Low Stock' },
                  { key: 'out_of_stock', label: 'Out of Stock' },
                ].map((st) => (
                  <button
                    key={st.key}
                    onClick={() => {
                      setStockStatus(st.key as any);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      stockStatus === st.key
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Products Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-20 text-center text-slate-500 text-sm">
                <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                Loading inventory catalog...
              </div>
            ) : products.length === 0 ? (
              <div className="py-20 text-center text-slate-500">
                <Boxes className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                <h3 className="text-base font-bold text-slate-700">No products found</h3>
                <p className="text-xs text-slate-400 mt-1">Try tweaking your search or filter criteria.</p>
                {(searchQuery || selectedCategory || stockStatus !== 'all') && (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      handleCategoryChange('');
                      setStockStatus('all');
                      setPage(1);
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Filters</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-4">PRODUCT & SKU</th>
                      <th className="px-6 py-4">CATEGORY</th>
                      <th className="px-6 py-4">UNIT</th>
                      <th className="px-6 py-4">SELLING PRICE</th>
                      {isOwner && <th className="px-6 py-4">PURCHASE COST</th>}
                      <th className="px-6 py-4">CURRENT STOCK</th>
                      <th className="px-6 py-4 text-right">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((p) => {
                      const isOutOfStock = p.stock <= 0;
                      const isLowStock = p.stock > 0 && p.stock <= p.minStock;
                      const categoryName = typeof p.category === 'object' ? p.category.name : 'Category';
                      const diffDays = p.expDate
                        ? Math.ceil((new Date(p.expDate).getTime() - new Date().setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24))
                        : null;

                      return (
                        <tr key={p._id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5 flex-wrap">
                              <span>{p.name}</span>
                              {p.brand && (
                                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                  {p.brand}
                                </span>
                              )}
                              {p.isClearance && (
                                <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 border border-amber-200">
                                  🔥 CLEARANCE
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-400 font-mono">
                              <span>SKU: {p.sku}</span>
                              {p.shelfLocation && (
                                <>
                                  <span>•</span>
                                  <span className="font-sans text-slate-500 font-medium">
                                    📍 {p.shelfLocation}
                                  </span>
                                </>
                              )}
                              {p.expDate && (
                                <>
                                  <span>•</span>
                                  <span className="font-sans text-slate-500 font-medium">
                                    Exp: {new Date(p.expDate).toLocaleDateString()}
                                  </span>
                                  {diffDays !== null && (
                                    diffDays < 0 ? (
                                      <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-rose-100 text-rose-700">
                                        EXPIRED
                                      </span>
                                    ) : diffDays <= 7 ? (
                                      <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 border border-rose-200">
                                        ⚠️ {diffDays}d left
                                      </span>
                                    ) : diffDays <= 15 ? (
                                      <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                        ⏳ {diffDays}d left
                                      </span>
                                    ) : (
                                      <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                                        {diffDays}d
                                      </span>
                                    )
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                              <Tag className="w-3 h-3 text-slate-400" />
                              <span>{categoryName}</span>
                            </span>
                          </td>
                          <td className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">
                            {p.unit}
                          </td>
                          <td className="px-6 py-4 font-bold text-slate-900 text-sm">
                            {p.isClearance ? (
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="line-through text-slate-400 text-xs">
                                    ৳{p.sellingPrice.toFixed(0)}
                                  </span>
                                  <span className="font-black text-rose-600">
                                    ৳{p.clearancePrice?.toFixed(2) || (p.sellingPrice * (1 - (p.clearanceDiscountPercent || 20) / 100)).toFixed(2)}
                                  </span>
                                </div>
                                <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded mt-0.5">
                                  🔥 -{p.clearanceDiscountPercent}% Clearance
                                </span>
                              </div>
                            ) : (
                              <span>৳{p.sellingPrice.toFixed(2)}</span>
                            )}
                          </td>
                          {isOwner && (
                            <td className="px-6 py-4 text-sm font-medium text-slate-500">
                              {p.purchasePrice !== undefined ? `৳${p.purchasePrice.toFixed(2)}` : '—'}
                            </td>
                          )}
                          <td className="px-6 py-4">
                            {isOutOfStock ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                <PackageX className="w-3.5 h-3.5" />
                                Out of Stock (0)
                              </span>
                            ) : isLowStock ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Low ({p.stock} {p.unit})
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <PackageCheck className="w-3.5 h-3.5" />
                                {p.stock} {p.unit}
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            {isOwner ? (
                              <div className="flex items-center justify-end gap-1">
                                {(isLowStock || isOutOfStock) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      navigate(`/suppliers?tab=orders&action=create&productId=${p._id}`)
                                    }
                                    className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                    title="Create Restock Purchase Order"
                                  >
                                    <Truck className="w-4 h-4" />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => setSelectedClearanceItem(p)}
                                  className={`p-1.5 rounded-lg transition-colors ${
                                    p.isClearance
                                      ? 'text-amber-600 bg-amber-50 hover:bg-amber-100'
                                      : 'text-slate-400 hover:text-amber-600 hover:bg-amber-50'
                                  }`}
                                  title="Clearance Sale / Expiry Discount"
                                >
                                  <Flame className="w-4 h-4" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setAdjustingProduct(p);
                                    setAdjustForm({ direction: 'deduct', quantity: 1, reason: '' });
                                    setFormError(null);
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                                  title="Adjust Stock (Damage / Recount)"
                                >
                                  <SlidersHorizontal className="w-4 h-4" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => navigate(`/products/${p._id}/edit`)}
                                  className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                                  title="Edit Product Details"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRequestingProduct(p);
                                    setIsRestockModalOpen(true);
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                    isOutOfStock
                                      ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 shadow-xs'
                                      : isLowStock
                                      ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                  }`}
                                  title="Request owner to restock this product"
                                >
                                  <PackagePlus className="w-3.5 h-3.5" />
                                  <span>Request Restock</span>
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="px-6 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 bg-slate-50/50">
                <div>
                  Showing page <span className="font-bold text-slate-800">{page}</span> of{' '}
                  <span className="font-bold text-slate-800">{totalPages}</span> (
                  <span className="font-semibold text-slate-700">{totalProducts} total products</span>)
                </div>
                <div className="flex items-center gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => fetchProducts(page - 1)}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => fetchProducts(page + 1)}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB: RESTOCK REQUESTS (Both Owner & Salesman)                             */}
      {/* ========================================================================= */}
      {activeTab === 'requests' && (
        <div className="space-y-6">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                  Pending Review
                </p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">
                  {requestsSummary.pending}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Awaiting owner approval</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                  Approved / Ordered
                </p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">
                  {requestsSummary.approved}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Procurement in progress</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                  Fulfilled & Restocked
                </p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">
                  {requestsSummary.fulfilled}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Stock replenished</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <PackageCheck className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Total Requests
                </p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">
                  {requestsSummary.total}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Lifetime demand logs</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                <ClipboardList className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold uppercase text-slate-400 mr-1">Status:</span>
              {[
                { key: 'all', label: `All (${requestsSummary.total})` },
                { key: 'pending', label: `Pending (${requestsSummary.pending})` },
                { key: 'approved', label: `Approved (${requestsSummary.approved})` },
                { key: 'fulfilled', label: `Fulfilled (${requestsSummary.fulfilled})` },
                { key: 'rejected', label: 'Rejected' },
              ].map((st) => (
                <button
                  key={st.key}
                  onClick={() => setRequestStatusFilter(st.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    requestStatusFilter === st.key
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase text-slate-400 mr-1">Urgency:</span>
              <button
                onClick={() => setRequestPriorityFilter(requestPriorityFilter === 'urgent' ? 'all' : 'urgent')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-all ${
                  requestPriorityFilter === 'urgent'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Urgent Only</span>
              </button>
            </div>
          </div>

          {/* Requests Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {requestsLoading ? (
              <div className="py-20 text-center text-slate-500 text-sm">
                <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                Loading restock requests...
              </div>
            ) : requests.length === 0 ? (
              <div className="py-20 text-center text-slate-500 p-6">
                <ClipboardList className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                <h3 className="text-base font-bold text-slate-700">No restock requests found</h3>
                <p className="text-xs text-slate-400 mt-1">
                  When a salesman requests replenishment for low-stock items, it will appear here.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRequestingProduct(null);
                    setIsRestockModalOpen(true);
                  }}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all"
                >
                  <PackagePlus className="w-4 h-4" />
                  <span>+ Create Restock Request</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-4">PRODUCT & CURRENT STOCK</th>
                      <th className="px-6 py-4">REQUESTED DEMAND</th>
                      <th className="px-6 py-4">REQUESTED BY</th>
                      <th className="px-6 py-4">PRIORITY</th>
                      <th className="px-6 py-4">STATUS</th>
                      <th className="px-6 py-4">NOTES & TIMELINE</th>
                      <th className="px-6 py-4 text-right">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {requests.map((reqItem) => {
                      const prod = reqItem.product;
                      const isUrgent = reqItem.priority === 'urgent';
                      const requesterName =
                        typeof reqItem.requestedBy === 'object' ? reqItem.requestedBy?.name : 'Staff';
                      const requesterRole =
                        typeof reqItem.requestedBy === 'object' ? reqItem.requestedBy?.role : 'salesman';

                      return (
                        <tr key={reqItem._id} className="hover:bg-slate-50/70 transition-colors">
                          {/* Product */}
                          <td className="px-6 py-4">
                            <div className="font-bold text-slate-900 text-sm">{prod?.name || 'Unknown Product'}</div>
                            <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-400 font-mono">
                              <span>SKU: {prod?.sku}</span>
                              <span>•</span>
                              <span className="font-sans font-semibold text-slate-600">
                                Current: {prod?.stock !== undefined ? `${prod.stock} ${prod.unit}` : '—'}
                              </span>
                            </div>
                          </td>

                          {/* Requested Qty */}
                          <td className="px-6 py-4">
                            <span className="text-base font-black text-slate-900">
                              {reqItem.requestedQty}
                            </span>{' '}
                            <span className="text-xs font-bold text-slate-500 uppercase font-mono">
                              {prod?.unit || 'units'}
                            </span>
                          </td>

                          {/* Requested By */}
                          <td className="px-6 py-4 text-xs">
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-slate-400" />
                              <span>{requesterName}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 capitalize mt-0.5">
                              {requesterRole} • {new Date(reqItem.createdAt).toLocaleDateString()}
                            </div>
                          </td>

                          {/* Priority */}
                          <td className="px-6 py-4">
                            {isUrgent ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-rose-50 text-rose-700 border border-rose-200">
                                <Flame className="w-3.5 h-3.5" />
                                Urgent
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                                Routine
                              </span>
                            )}
                          </td>

                          {/* Status */}
                          <td className="px-6 py-4">
                            {reqItem.status === 'pending' && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                <Clock className="w-3.5 h-3.5" />
                                Pending Review
                              </span>
                            )}
                            {reqItem.status === 'approved' && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Approved (Buying)
                              </span>
                            )}
                            {reqItem.status === 'fulfilled' && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200">
                                <PackageCheck className="w-3.5 h-3.5" />
                                Fulfilled & Stocked
                              </span>
                            )}
                            {reqItem.status === 'rejected' && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200">
                                <XCircle className="w-3.5 h-3.5" />
                                Rejected
                              </span>
                            )}
                          </td>

                          {/* Notes */}
                          <td className="px-6 py-4 text-xs max-w-xs">
                            {reqItem.reason && (
                              <p className="text-slate-700 italic">
                                "{reqItem.reason}"
                              </p>
                            )}
                            {reqItem.ownerNotes && (
                              <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                                Owner note: {reqItem.ownerNotes}
                              </p>
                            )}
                            {reqItem.fulfilledAt && (
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                Restocked {new Date(reqItem.fulfilledAt).toLocaleDateString()}
                              </p>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="px-6 py-4 text-right">
                            {isOwner ? (
                              <div className="flex items-center justify-end gap-1.5">
                                {reqItem.status === 'pending' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleApproveRequest(reqItem)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                                      title="Approve Restock Request"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>Approve</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDirectRestockRequest(reqItem);
                                        setIsDirectRestockModalOpen(true);
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-colors"
                                      title="Direct Restock & Add to Inventory Now"
                                    >
                                      <PackageCheck className="w-3.5 h-3.5" />
                                      <span>+ Add Stock</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleRejectRequest(reqItem)}
                                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                      title="Reject Request"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </>
                                )}

                                {reqItem.status === 'approved' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDirectRestockRequest(reqItem);
                                        setIsDirectRestockModalOpen(true);
                                      }}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-all"
                                      title="Add purchased goods directly to stock"
                                    >
                                      <PackageCheck className="w-3.5 h-3.5" />
                                      <span>+ Add Stock</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        navigate(`/suppliers?tab=orders&action=create&productId=${prod?._id}`)
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
                                      title="Create Restock Purchase Order"
                                    >
                                      <Truck className="w-3.5 h-3.5" />
                                      <span>PO</span>
                                    </button>
                                  </>
                                )}

                                {reqItem.status === 'fulfilled' && (
                                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                    <span>Stock Restocked</span>
                                  </span>
                                )}

                                {reqItem.status === 'rejected' && (
                                  <span className="text-xs font-medium text-slate-400">
                                    Closed
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="flex items-center justify-end">
                                {reqItem.status === 'pending' && (
                                  <span className="text-xs text-amber-700 font-semibold bg-amber-50 px-2.5 py-1 rounded-lg">
                                    Waiting for Owner
                                  </span>
                                )}
                                {reqItem.status === 'approved' && (
                                  <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg">
                                    Approved • Buying
                                  </span>
                                )}
                                {reqItem.status === 'fulfilled' && (
                                  <span className="text-xs text-blue-700 font-bold bg-blue-50 px-2.5 py-1 rounded-lg">
                                    Stock Added ✓
                                  </span>
                                )}
                                {reqItem.status === 'rejected' && (
                                  <span className="text-xs text-rose-700 font-medium bg-rose-50 px-2.5 py-1 rounded-lg">
                                    Rejected
                                  </span>
                                )}
                              </div>
                            )}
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
      {/* TAB 2: LOW STOCK ALERTS                                                   */}
      {/* ========================================================================= */}
      {activeTab === 'low-stock' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-rose-50 border border-rose-200 p-5 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-rose-600 block">
                  Completely Out of Stock
                </span>
                <span className="text-2xl font-black text-rose-900">{lowStockData.outOfStockCount} items</span>
              </div>
              <PackageX className="w-10 h-10 text-rose-400" />
            </div>

            <div className="bg-amber-50 border border-amber-200 p-5 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-600 block">
                  Running Low (At or Below Min Level)
                </span>
                <span className="text-2xl font-black text-amber-900">{lowStockData.lowStockCount} items</span>
              </div>
              <AlertTriangle className="w-10 h-10 text-amber-400" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 font-bold text-slate-800 text-sm">
              Restock Reorder Suggestions
            </div>
            {lowStockLoading ? (
              <div className="py-16 text-center text-slate-500 text-sm">Loading alerts...</div>
            ) : [...lowStockData.outOfStock, ...lowStockData.lowStock].length === 0 ? (
              <div className="py-16 text-center text-slate-500">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                <h4 className="text-base font-bold text-slate-700">All Stock Levels Healthy!</h4>
                <p className="text-xs text-slate-400 mt-1">No products are currently at or below their alert threshold.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-4">PRODUCT NAME</th>
                      <th className="px-6 py-4">CURRENT STOCK</th>
                      <th className="px-6 py-4">MIN ALERT LEVEL</th>
                      <th className="px-6 py-4">SUGGESTED RESTOCK QTY</th>
                      <th className="px-6 py-4 text-right">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...lowStockData.outOfStock, ...lowStockData.lowStock].map((item) => (
                      <tr key={item._id} className="hover:bg-slate-50">
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-900">{item.name}</div>
                          <div className="text-xs font-mono text-slate-400">SKU: {item.sku}</div>
                        </td>
                        <td className="px-6 py-4 font-bold text-rose-600">
                          {item.stock} {item.unit}
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-600">
                          {item.minStock} {item.unit}
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg text-xs">
                            +{item.suggestedRestockQty} {item.unit}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right space-x-2">
                          {isOwner ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setAdjustingProduct(item);
                                  setAdjustForm({ direction: 'add', quantity: item.suggestedRestockQty, reason: 'Restock addition' });
                                }}
                                className="text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg transition-colors"
                              >
                                Manual Adjust
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  navigate(`/suppliers?tab=orders&action=create&productId=${item._id}`);
                                }}
                                className="inline-flex items-center gap-1 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg shadow-sm transition-all"
                              >
                                <Truck className="w-3.5 h-3.5" />
                                <span>Restock PO</span>
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setRequestingProduct(item);
                                setIsRestockModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 rounded-xl shadow-sm transition-all"
                            >
                              <PackagePlus className="w-3.5 h-3.5" />
                              <span>Request Restock</span>
                            </button>
                          )}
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
      {/* TAB 3: STOCK LEDGER / MOVEMENTS                                           */}
      {/* ========================================================================= */}
      {activeTab === 'movements' && isOwner && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-sm">Stock Movement Ledger (Audit Log)</h3>
            <span className="text-xs text-slate-400">Every stock increment & decrement is recorded</span>
          </div>

          {movementsLoading ? (
            <div className="py-16 text-center text-slate-500 text-sm">Loading ledger history...</div>
          ) : movements.length === 0 ? (
            <div className="py-16 text-center text-slate-500">
              <History className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <h4 className="text-base font-bold text-slate-700">No stock movements recorded yet</h4>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-4">TIMESTAMP</th>
                    <th className="px-6 py-4">PRODUCT</th>
                    <th className="px-6 py-4">TYPE</th>
                    <th className="px-6 py-4">QTY CHANGE</th>
                    <th className="px-6 py-4">BALANCE AFTER</th>
                    <th className="px-6 py-4">REASON / NOTES</th>
                    <th className="px-6 py-4">INITIATED BY</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {movements.map((m) => {
                    const isPositive = m.qtyChange > 0;
                    return (
                      <tr key={m._id} className="hover:bg-slate-50">
                        <td className="px-6 py-3.5 text-slate-500">
                          {new Date(m.createdAt).toLocaleString()}
                        </td>
                        <td className="px-6 py-3.5 font-bold text-slate-900">
                          {typeof m.product === 'object' ? m.product.name : 'Product'}
                        </td>
                        <td className="px-6 py-3.5">
                          <span className="uppercase font-mono text-[10px] px-2 py-0.5 rounded bg-slate-100 font-bold text-slate-700">
                            {m.type}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 font-bold">
                          <span className={isPositive ? 'text-emerald-600' : 'text-rose-600'}>
                            {isPositive ? `+${m.qtyChange}` : m.qtyChange}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 font-semibold text-slate-800">
                          {m.balanceAfter}
                        </td>
                        <td className="px-6 py-3.5 text-slate-600 italic">
                          {m.reason || '—'}
                        </td>
                        <td className="px-6 py-3.5 font-medium text-slate-700">
                          {typeof m.user === 'object' ? m.user.name : 'Staff'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: EXPIRY TRACKING & CLEARANCE ALERTS                                 */}
      {/* ========================================================================= */}
      {activeTab === 'expiry' && (
        <div className="space-y-6">
          {/* Top 4 KPI Alert Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Expired */}
            <div
              onClick={() => setExpiryTabWindow('expired')}
              className={`p-5 rounded-2xl border transition-all cursor-pointer ${
                expiryTabWindow === 'expired'
                  ? 'bg-rose-50 border-rose-400 ring-2 ring-rose-300'
                  : 'bg-white border-slate-200 hover:border-rose-300 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between text-rose-700">
                <span className="text-xs font-bold uppercase tracking-wider">{t.expiry.expired}</span>
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-3xl font-black text-rose-700">
                  {expiryData?.expiredCount || 0}
                </span>
                <span className="text-xs text-rose-500 font-semibold">{t.common.items}</span>
              </div>
            </div>

            {/* 7 Days Left */}
            <div
              onClick={() => setExpiryTabWindow('7')}
              className={`p-5 rounded-2xl border transition-all cursor-pointer ${
                expiryTabWindow === '7'
                  ? 'bg-rose-50 border-rose-400 ring-2 ring-rose-300'
                  : 'bg-white border-slate-200 hover:border-rose-300 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between text-rose-600">
                <span className="text-xs font-bold uppercase tracking-wider">{t.expiry.within7Days}</span>
                <Clock className="w-5 h-5 animate-pulse" />
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-3xl font-black text-rose-600">
                  {expiryData?.within7DaysCount || 0}
                </span>
                <span className="text-xs text-rose-500 font-semibold">{t.common.items}</span>
              </div>
            </div>

            {/* 15 Days Left */}
            <div
              onClick={() => setExpiryTabWindow('15')}
              className={`p-5 rounded-2xl border transition-all cursor-pointer ${
                expiryTabWindow === '15'
                  ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-300'
                  : 'bg-white border-slate-200 hover:border-amber-300 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between text-amber-700">
                <span className="text-xs font-bold uppercase tracking-wider">{t.expiry.within15Days}</span>
                <Clock className="w-5 h-5" />
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-3xl font-black text-amber-700">
                  {expiryData?.within15DaysCount || 0}
                </span>
                <span className="text-xs text-amber-600 font-semibold">{t.common.items}</span>
              </div>
            </div>

            {/* 30 Days Left */}
            <div
              onClick={() => setExpiryTabWindow('30')}
              className={`p-5 rounded-2xl border transition-all cursor-pointer ${
                expiryTabWindow === '30'
                  ? 'bg-blue-50 border-blue-400 ring-2 ring-blue-300'
                  : 'bg-white border-slate-200 hover:border-blue-300 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between text-blue-700">
                <span className="text-xs font-bold uppercase tracking-wider">{t.expiry.within30Days}</span>
                <Clock className="w-5 h-5" />
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-3xl font-black text-blue-700">
                  {expiryData?.within30DaysCount || 0}
                </span>
                <span className="text-xs text-blue-500 font-semibold">{t.common.items}</span>
              </div>
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Toolbar */}
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: 'all', label: t.common.all },
                  { id: 'expired', label: t.expiry.expired },
                  { id: '7', label: t.expiry.within7Days },
                  { id: '15', label: t.expiry.within15Days },
                  { id: '30', label: t.expiry.within30Days },
                  { id: 'clearance', label: `🔥 ${t.expiry.clearanceSale}` },
                ].map((flt) => (
                  <button
                    key={flt.id}
                    type="button"
                    onClick={() => setExpiryTabWindow(flt.id as any)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      expiryTabWindow === flt.id
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                    }`}
                  >
                    {flt.label}
                  </button>
                ))}
              </div>

              {expiryData?.totalStockValueAtRisk !== undefined && (
                <div className="text-xs text-slate-500 flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                  <span>{t.expiry.valueAtRisk}:</span>
                  <span className="font-extrabold text-rose-600">
                    ৳{formatNumber(expiryData.totalStockValueAtRisk.toFixed(2))}
                  </span>
                </div>
              )}
            </div>

            {expiryLoading ? (
              <div className="py-16 text-center text-slate-500 text-sm">Loading expiry data...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-500">
                    <tr>
                      <th className="px-6 py-4">PRODUCT & SKU</th>
                      <th className="px-6 py-4">CATEGORY</th>
                      <th className="px-6 py-4">STOCK</th>
                      <th className="px-6 py-4">EXPIRY DATE</th>
                      <th className="px-6 py-4">PRICING & CLEARANCE</th>
                      <th className="px-6 py-4 text-right">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(() => {
                      const list = (expiryData?.items || []).filter((it: any) => {
                        if (expiryTabWindow === 'expired') return it.status === 'expired';
                        if (expiryTabWindow === '7') return it.status === 'within_7_days';
                        if (expiryTabWindow === '15') return it.status === 'within_15_days';
                        if (expiryTabWindow === '30') return it.status === 'within_30_days';
                        if (expiryTabWindow === 'clearance') return it.isClearance;
                        return true;
                      });

                      if (list.length === 0) {
                        return (
                          <tr>
                            <td colSpan={6} className="text-center py-12 text-slate-400">
                              <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-500" />
                              <p className="font-bold text-sm text-slate-700">{t.expiry.noExpiringProducts}</p>
                              <p className="text-xs">{t.expiry.allProductsSafe}</p>
                            </td>
                          </tr>
                        );
                      }

                      return list.map((item: any) => {
                        const catName = typeof item.category === 'object' ? item.category?.name : item.category;

                        return (
                          <tr key={item._id} className="hover:bg-slate-50/70 transition-colors">
                            {/* Product Info */}
                            <td className="px-6 py-4">
                              <div className="font-bold text-slate-900 text-sm">{item.name}</div>
                              <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                SKU: {item.sku}
                                {item.shelfLocation && ` • 📍 ${item.shelfLocation}`}
                              </div>
                            </td>

                            {/* Category */}
                            <td className="px-6 py-4 text-slate-600 font-medium">{catName || '—'}</td>

                            {/* Stock */}
                            <td className="px-6 py-4 font-bold text-slate-800">
                              {item.stock} {item.unit}
                            </td>

                            {/* Expiry Date & Countdown */}
                            <td className="px-6 py-4">
                              <div className="font-medium text-slate-700">
                                {new Date(item.expDate).toLocaleDateString()}
                              </div>
                              <div className="mt-0.5">
                                {item.status === 'expired' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-200">
                                    <AlertTriangle className="w-3 h-3 text-rose-600" />
                                    <span>{t.expiry.expiredBadge} ({Math.abs(item.daysRemaining)} {t.expiry.daysAgo})</span>
                                  </span>
                                ) : item.status === 'within_7_days' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200">
                                    <Clock className="w-3 h-3 text-rose-500 animate-pulse" />
                                    <span>{item.daysRemaining} {t.expiry.daysLeft} (Urgent)</span>
                                  </span>
                                ) : item.status === 'within_15_days' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200">
                                    <Clock className="w-3 h-3 text-amber-500" />
                                    <span>{item.daysRemaining} {t.expiry.daysLeft}</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
                                    <span>{item.daysRemaining} {t.expiry.daysLeft}</span>
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Pricing Status */}
                            <td className="px-6 py-4">
                              {item.isClearance ? (
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <span className="line-through text-slate-400 text-xs">
                                      ৳{item.sellingPrice.toFixed(0)}
                                    </span>
                                    <span className="font-black text-rose-600 text-sm">
                                      ৳{item.clearancePrice?.toFixed(2) || (item.sellingPrice * (1 - (item.clearanceDiscountPercent || 20) / 100)).toFixed(2)}
                                    </span>
                                  </div>
                                  <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded mt-0.5">
                                    🔥 -{item.clearanceDiscountPercent}% Clearance
                                  </span>
                                </div>
                              ) : (
                                <span className="font-bold text-slate-800">৳{item.sellingPrice.toFixed(2)}</span>
                              )}
                            </td>

                            {/* Action Button */}
                            <td className="px-6 py-4 text-right">
                              {isOwner && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedClearanceItem(item)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs ${
                                    item.isClearance
                                      ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300'
                                      : 'bg-linear-to-r from-amber-500 to-rose-600 hover:from-amber-600 hover:to-rose-700 text-white shadow-amber-600/20'
                                  }`}
                                >
                                  <Flame className="w-3.5 h-3.5" />
                                  <span>{item.isClearance ? t.expiry.editClearance : t.expiry.setClearance}</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CREATE CATEGORY                                                    */}
      {/* ========================================================================= */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-900">New Category</h3>
              <button onClick={() => setIsCategoryModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateCategory} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Category Name</label>
                <input
                  type="text"
                  required
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  placeholder="e.g. Dairy, Spices, Bakery"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Description (Optional)</label>
                <textarea
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                  placeholder="Short note about this category..."
                  rows={2}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                ></textarea>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? 'Creating...' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: MANUAL STOCK ADJUSTMENT                                          */}
      {/* ========================================================================= */}
      {adjustingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Adjust Stock</h3>
                <p className="text-xs text-slate-500">{adjustingProduct.name}</p>
              </div>
              <button onClick={() => setAdjustingProduct(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-4 p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">Current Stock:</span>
              <span className="font-bold text-slate-900">{adjustingProduct.stock} {adjustingProduct.unit}</span>
            </div>

            {formError && (
              <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleAdjustStock} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Adjustment Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustForm({ ...adjustForm, direction: 'add' })}
                    className={`py-2 rounded-xl font-bold border transition-all ${
                      adjustForm.direction === 'add'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    + Add Stock
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustForm({ ...adjustForm, direction: 'deduct' })}
                    className={`py-2 rounded-xl font-bold border transition-all ${
                      adjustForm.direction === 'deduct'
                        ? 'bg-rose-50 text-rose-800 border-rose-300'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    - Deduct (Damage/Loss)
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Quantity</label>
                <input
                  type="number"
                  min="0.001"
                  step="any"
                  required
                  value={adjustForm.quantity}
                  onChange={(e) => setAdjustForm({ ...adjustForm, quantity: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Reason</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Broken packaging, Physical recount"
                  value={adjustForm.reason}
                  onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAdjustingProduct(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? 'Adjusting...' : 'Save Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: SUBMIT RESTOCK REQUEST                                           */}
      {/* ========================================================================= */}
      <RestockRequestModal
        isOpen={isRestockModalOpen}
        onClose={() => {
          setIsRestockModalOpen(false);
          setRequestingProduct(null);
        }}
        product={requestingProduct}
        products={products}
        onSuccess={() => {
          fetchRequests();
          fetchProducts(page);
        }}
      />

      {/* ========================================================================= */}
      {/* MODAL 5: DIRECT RESTOCK (OWNER FULFILLMENT & INVENTORY INCREMENT)        */}
      {/* ========================================================================= */}
      <DirectRestockModal
        isOpen={isDirectRestockModalOpen}
        onClose={() => {
          setIsDirectRestockModalOpen(false);
          setDirectRestockRequest(null);
        }}
        request={directRestockRequest}
        onSuccess={() => {
          fetchRequests();
          fetchProducts(page);
          fetchLowStock();
        }}
      />

      {/* ========================================================================= */}
      {/* MODAL 6: CLEARANCE SALE / EXPIRY DISCOUNT                                 */}
      {/* ========================================================================= */}
      {selectedClearanceItem && (
        <ClearanceDiscountModal
          isOpen={Boolean(selectedClearanceItem)}
          onClose={() => setSelectedClearanceItem(null)}
          product={selectedClearanceItem}
          onSuccess={() => {
            fetchProducts(page);
            fetchExpiryAlerts();
            setSelectedClearanceItem(null);
          }}
        />
      )}
    </div>
  );
};

export default ProductsPage;
