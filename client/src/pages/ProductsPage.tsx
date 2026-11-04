import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  ProductDto, 
  CategoryDto, 
  StockMovementDto, 
  ProductUnit 
} from '@shopsphere/shared';
import { 
  Boxes, 
  Plus, 
  Search, 
  AlertTriangle, 
  Tag, 
  Edit2, 
  SlidersHorizontal, 
  History, 
  CheckCircle, 
  X, 
  AlertCircle,
  PackageCheck,
  PackageX,
  ChevronLeft,
  ChevronRight,
  FolderPlus
} from 'lucide-react';

export const ProductsPage: React.FC = () => {
  const { isOwner } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // Sync active tab & category filter with URL search params from Sidebar
  const activeTab = (searchParams.get('tab') as 'catalog' | 'low-stock' | 'movements') || 'catalog';
  const selectedCategory = searchParams.get('category') || '';

  const handleTabChange = (tab: 'catalog' | 'low-stock' | 'movements') => {
    const params: any = { tab };
    if (tab === 'catalog' && selectedCategory) {
      params.category = selectedCategory;
    }
    setSearchParams(params);
  };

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
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalProducts, setTotalProducts] = useState<number>(0);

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
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDto | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [adjustingProduct, setAdjustingProduct] = useState<ProductDto | null>(null);

  // Form States
  const [productForm, setProductForm] = useState({
    name: '',
    sku: '',
    category: '',
    unit: 'pcs' as ProductUnit,
    purchasePrice: 0,
    sellingPrice: 0,
    stock: 0,
    minStock: 5,
  });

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
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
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

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (activeTab === 'catalog') {
      fetchProducts(page);
    } else if (activeTab === 'low-stock') {
      fetchLowStock();
    } else if (activeTab === 'movements') {
      fetchMovements();
    }
  }, [activeTab, selectedCategory, stockStatus]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProducts(1);
  };

  // Open Create Product Modal
  const openCreateProductModal = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      sku: '',
      category: categories[0]?._id || '',
      unit: 'pcs',
      purchasePrice: 0,
      sellingPrice: 0,
      stock: 0,
      minStock: 5,
    });
    setFormError(null);
    setIsProductModalOpen(true);
  };

  // Open Edit Product Modal
  const openEditProductModal = (product: ProductDto) => {
    setEditingProduct(product);
    const catId = typeof product.category === 'object' ? product.category._id : product.category;
    setProductForm({
      name: product.name,
      sku: product.sku,
      category: catId,
      unit: product.unit,
      purchasePrice: product.purchasePrice || 0,
      sellingPrice: product.sellingPrice,
      stock: product.stock,
      minStock: product.minStock,
    });
    setFormError(null);
    setIsProductModalOpen(true);
  };

  // Save Product (Create or Update)
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setActionLoading(true);

    try {
      if (editingProduct) {
        await api.put(`/products/${editingProduct._id}`, productForm);
        setSuccessMessage(`Product "${productForm.name}" updated successfully!`);
      } else {
        await api.post('/products', productForm);
        setSuccessMessage(`Product "${productForm.name}" created successfully!`);
      }
      setIsProductModalOpen(false);
      fetchProducts(page);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Failed to save product');
    } finally {
      setActionLoading(false);
    }
  };

  // Create Category
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setActionLoading(true);

    try {
      await api.post('/categories', categoryForm);
      setSuccessMessage(`Category "${categoryForm.name}" created!`);
      setIsCategoryModalOpen(false);
      setCategoryForm({ name: '', description: '' });
      fetchCategories();
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Failed to create category');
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

      setSuccessMessage(`Stock adjusted for ${adjustingProduct.name}!`);
      setAdjustingProduct(null);
      setAdjustForm({ direction: 'deduct', quantity: 1, reason: '' });
      fetchProducts(page);
      if (activeTab === 'low-stock') fetchLowStock();
      if (activeTab === 'movements') fetchMovements();
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Failed to adjust stock');
    } finally {
      setActionLoading(false);
    }
  };

  // Active Category Name (if selected via sidebar sub-menu)
  const activeCategoryObj = categories.find((c) => c._id === selectedCategory);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Boxes className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Products & Inventory</h1>
              <p className="text-xs text-slate-500 font-medium">
                Live stock tracking, retail pricing, low-stock alerts, and ledger history
              </p>
            </div>
          </div>
        </div>

        {isOwner && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setFormError(null);
                setIsCategoryModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold px-3.5 py-2.5 rounded-xl text-xs shadow-sm transition-all"
            >
              <FolderPlus className="w-4 h-4 text-slate-500" />
              <span>New Category</span>
            </button>

            <button
              onClick={openCreateProductModal}
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl shadow-md shadow-emerald-600/20 text-xs transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          </div>
        )}
      </div>

      {/* Success Notification */}
      {successMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span className="font-medium">{successMessage}</span>
        </div>
      )}

      {/* Category Filter Active Indicator Banner */}
      {selectedCategory && (
        <div className="mb-5 p-3 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Tag className="w-3.5 h-3.5 text-emerald-600" />
            <span>Filtering by category:</span>
            <strong className="text-slate-900 font-bold">{activeCategoryObj?.name || 'Selected Category'}</strong>
          </div>
          <button
            onClick={() => handleCategoryChange('')}
            className="text-xs font-bold text-slate-500 hover:text-slate-800 underline"
          >
            Clear Filter
          </button>
        </div>
      )}

      {/* Sub Tabs Navigation (Synced with Sidebar) */}
      <div className="flex items-center gap-2 border-b border-slate-200 mb-6">
        <button
          onClick={() => handleTabChange('catalog')}
          className={`pb-3 px-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'catalog'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Boxes className="w-4 h-4" />
          <span>Product Catalog ({totalProducts})</span>
        </button>

        {isOwner && (
          <>
            <button
              onClick={() => handleTabChange('low-stock')}
              className={`pb-3 px-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
                activeTab === 'low-stock'
                  ? 'border-amber-500 text-amber-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>Low Stock Alerts</span>
              {lowStockData.totalAlerts > 0 && (
                <span className="bg-amber-100 text-amber-800 text-xs px-2 py-0.5 rounded-full font-bold">
                  {lowStockData.totalAlerts}
                </span>
              )}
            </button>

            <button
              onClick={() => handleTabChange('movements')}
              className={`pb-3 px-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
                activeTab === 'movements'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <History className="w-4 h-4 text-blue-500" />
              <span>Stock Ledger</span>
            </button>
          </>
        )}
      </div>

      {/* TAB 1: PRODUCT CATALOG */}
      {activeTab === 'catalog' && (
        <div>
          {/* Filters & Search Toolbar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 mb-6 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
            <form onSubmit={handleSearchSubmit} className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name or SKU / Barcode..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
              />
            </form>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
              {/* Category Dropdown */}
              <select
                value={selectedCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>

              {/* Stock Status Filter Buttons */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {(['all', 'in_stock', 'low_stock', 'out_of_stock'] as const).map((status) => (
                  <button
                    key={status}
                    onClick={() => {
                      setStockStatus(status);
                      setPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold capitalize transition-all ${
                      stockStatus === status
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {status.replace('_', ' ')}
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
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-4">Product & SKU</th>
                      <th className="px-6 py-4">Category</th>
                      <th className="px-6 py-4">Unit</th>
                      <th className="px-6 py-4">Selling Price</th>
                      {isOwner && <th className="px-6 py-4">Purchase Cost</th>}
                      <th className="px-6 py-4">Current Stock</th>
                      {isOwner && <th className="px-6 py-4 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((p) => {
                      const isOutOfStock = p.stock <= 0;
                      const isLowStock = p.stock > 0 && p.stock <= p.minStock;

                      return (
                        <tr key={p._id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-bold text-slate-900">{p.name}</div>
                            <div className="text-xs font-mono text-slate-400">SKU: {p.sku}</div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                              <Tag className="w-3 h-3 text-slate-400" />
                              {typeof p.category === 'object' ? p.category.name : 'Category'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-xs font-bold uppercase text-slate-600">
                            {p.unit}
                          </td>
                          <td className="px-6 py-4 font-bold text-slate-900">
                            ৳{p.sellingPrice.toFixed(2)}
                          </td>
                          {isOwner && (
                            <td className="px-6 py-4 text-xs font-medium text-slate-500">
                              {p.purchasePrice !== undefined ? `৳${p.purchasePrice.toFixed(2)}` : '—'}
                            </td>
                          )}
                          <td className="px-6 py-4">
                            {isOutOfStock ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                <PackageX className="w-3.5 h-3.5" />
                                Out of Stock (0)
                              </span>
                            ) : isLowStock ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Low ({p.stock} {p.unit})
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <PackageCheck className="w-3.5 h-3.5" />
                                {p.stock} {p.unit}
                              </span>
                            )}
                          </td>
                          {isOwner && (
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {/* Manual Adjustment Modal Button */}
                                <button
                                  onClick={() => {
                                    setAdjustingProduct(p);
                                    setAdjustForm({ direction: 'deduct', quantity: 1, reason: '' });
                                    setFormError(null);
                                  }}
                                  className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                                  title="Adjust Stock (Damage/Correction)"
                                >
                                  <SlidersHorizontal className="w-4 h-4" />
                                </button>

                                {/* Edit Product Button */}
                                <button
                                  onClick={() => openEditProductModal(p)}
                                  className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                                  title="Edit Product"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <div>
                  Showing page <span className="font-bold text-slate-800">{page}</span> of{' '}
                  <span className="font-bold text-slate-800">{totalPages}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => fetchProducts(page - 1)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => fetchProducts(page + 1)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LOW STOCK ALERTS */}
      {activeTab === 'low-stock' && isOwner && (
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
                <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                <h4 className="text-base font-bold text-slate-700">All Stock Levels Healthy!</h4>
                <p className="text-xs text-slate-400 mt-1">No products are currently at or below their alert threshold.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-4">Product Name</th>
                      <th className="px-6 py-4">Current Stock</th>
                      <th className="px-6 py-4">Min Alert Level</th>
                      <th className="px-6 py-4">Suggested Restock Qty</th>
                      <th className="px-6 py-4 text-right">Action</th>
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
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => {
                              setAdjustingProduct(item);
                              setAdjustForm({ direction: 'add', quantity: item.suggestedRestockQty, reason: 'Restock addition' });
                            }}
                            className="text-xs font-bold bg-slate-900 text-white px-3 py-1.5 rounded-lg hover:bg-slate-800"
                          >
                            Quick Restock
                          </button>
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

      {/* TAB 3: STOCK LEDGER / MOVEMENTS */}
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
                    <th className="px-6 py-4">Timestamp</th>
                    <th className="px-6 py-4">Product</th>
                    <th className="px-6 py-4">Type</th>
                    <th className="px-6 py-4">Qty Change</th>
                    <th className="px-6 py-4">Balance After</th>
                    <th className="px-6 py-4">Reason / Notes</th>
                    <th className="px-6 py-4">Initiated By</th>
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

      {/* MODAL 1: ADD / EDIT PRODUCT */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button onClick={() => setIsProductModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Product Name</label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  placeholder="e.g. Miniket Rice 5kg"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">SKU / Barcode</label>
                  <input
                    type="text"
                    required
                    value={productForm.sku}
                    onChange={(e) => setProductForm({ ...productForm, sku: e.target.value.toUpperCase() })}
                    placeholder="e.g. RICE-001"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Category</label>
                  <select
                    required
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="" disabled>Select category</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Unit</label>
                  <select
                    value={productForm.unit}
                    onChange={(e) => setProductForm({ ...productForm, unit: e.target.value as ProductUnit })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="pcs">pcs</option>
                    <option value="kg">kg</option>
                    <option value="litre">litre</option>
                    <option value="packet">packet</option>
                    <option value="gm">gm</option>
                    <option value="box">box</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Selling Price (৳)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={productForm.sellingPrice}
                    onChange={(e) => setProductForm({ ...productForm, sellingPrice: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Purchase Cost (৳)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={productForm.purchasePrice}
                    onChange={(e) => setProductForm({ ...productForm, purchasePrice: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">
                    {editingProduct ? 'Current Stock' : 'Initial Stock'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Min Stock Alert Level</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={productForm.minStock}
                    onChange={(e) => setProductForm({ ...productForm, minStock: parseInt(e.target.value) || 0 })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CREATE CATEGORY */}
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

              <div className="pt-2 flex justify-end gap-2">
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

      {/* MODAL 3: MANUAL STOCK ADJUSTMENT (DAMAGE / CORRECTION) */}
      {adjustingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900">Manual Stock Adjustment</h3>
              </div>
              <button onClick={() => setAdjustingProduct(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 mb-4 text-xs">
              <span className="text-slate-500 block">Product:</span>
              <span className="font-bold text-slate-900 text-sm">{adjustingProduct.name}</span>
              <div className="text-slate-600 mt-1">
                Current Stock: <strong className="text-emerald-700">{adjustingProduct.stock} {adjustingProduct.unit}</strong>
              </div>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleAdjustStock} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1.5">Adjustment Action</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustForm({ ...adjustForm, direction: 'deduct' })}
                    className={`py-2 px-3 rounded-xl font-bold border transition-all ${
                      adjustForm.direction === 'deduct'
                        ? 'bg-rose-50 border-rose-300 text-rose-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Deduct (-) Damage / Loss
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdjustForm({ ...adjustForm, direction: 'add' })}
                    className={`py-2 px-3 rounded-xl font-bold border transition-all ${
                      adjustForm.direction === 'add'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Add (+) Stock Addition
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">
                  Quantity ({adjustingProduct.unit})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={adjustForm.quantity}
                  onChange={(e) => setAdjustForm({ ...adjustForm, quantity: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">
                  Mandatory Reason <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={adjustForm.reason}
                  onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
                  placeholder="e.g. Expired date, broken packet, count correction..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />

                {/* Quick reason suggestions */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {['Damaged in storage', 'Expired date', 'Inventory audit count', 'Returned to vendor'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setAdjustForm({ ...adjustForm, reason: s })}
                      className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10px] text-slate-600 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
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
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white shadow-sm disabled:opacity-50"
                >
                  {actionLoading ? 'Recording...' : 'Apply Stock Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
