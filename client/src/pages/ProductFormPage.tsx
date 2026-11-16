import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { CategoryDto, ProductDto, ProductUnit } from '@shopsphere/shared';
import {
  Boxes,
  ArrowLeft,
  Save,
  Plus,
  RefreshCw,
  FolderPlus,
  Tag,
  Barcode,
  Calendar,
  Layers,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  HelpCircle,
  DollarSign,
  TrendingUp,
  X,
  FileText,
  Building2,
  Flame,
  Percent,
} from 'lucide-react';

export const ProductFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t, formatCurrency, formatNumber } = useLanguage();

  // Categories list
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  // Inline Category Creator state
  const [showInlineCategory, setShowInlineCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  // Form Fields
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('');
  const [unit, setUnit] = useState<ProductUnit>('pcs');
  const [purchasePrice, setPurchasePrice] = useState<number | ''>(0);
  const [sellingPrice, setSellingPrice] = useState<number | ''>(0);
  const [stock, setStock] = useState<number | ''>(0);
  const [minStock, setMinStock] = useState<number | ''>(5);
  const [batchNo, setBatchNo] = useState('');
  const [mfgDate, setMfgDate] = useState('');
  const [expDate, setExpDate] = useState('');
  const [shelfLocation, setShelfLocation] = useState('');
  const [description, setDescription] = useState('');
  const [isClearance, setIsClearance] = useState<boolean>(false);
  const [clearanceDiscountPercent, setClearanceDiscountPercent] = useState<number | ''>(20);
  const [clearancePrice, setClearancePrice] = useState<number | ''>('');
  const [clearanceReason, setClearanceReason] = useState<string>('');

  // Form Status
  const [pageLoading, setPageLoading] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createAnother, setCreateAnother] = useState(false);

  // Fetch Categories
  const fetchCategories = async () => {
    try {
      setCategoriesLoading(true);
      const res = await api.get<{ success: boolean; data: CategoryDto[] }>('/categories');
      setCategories(res.data.data);
      if (!isEditMode && res.data.data.length > 0 && !category) {
        setCategory(res.data.data[0]._id);
      }
    } catch (err) {
      console.error('Failed to load categories', err);
      toast.error('Failed to load categories list');
    } finally {
      setCategoriesLoading(false);
    }
  };

  // Fetch Product Details for Edit Mode
  const fetchProductDetails = async () => {
    if (!id) return;
    try {
      setPageLoading(true);
      const res = await api.get<{ success: boolean; data: ProductDto }>(`/products/${id}`);
      const prod = res.data.data;
      setName(prod.name || '');
      setBrand(prod.brand || '');
      setSku(prod.sku || '');
      const catId = typeof prod.category === 'object' ? prod.category._id : prod.category;
      setCategory(catId || '');
      setUnit(prod.unit || 'pcs');
      setPurchasePrice(prod.purchasePrice !== undefined ? prod.purchasePrice : 0);
      setSellingPrice(prod.sellingPrice || 0);
      setStock(prod.stock !== undefined ? prod.stock : 0);
      setMinStock(prod.minStock !== undefined ? prod.minStock : 5);
      setBatchNo(prod.batchNo || '');
      setMfgDate(prod.mfgDate ? prod.mfgDate.split('T')[0] : '');
      setExpDate(prod.expDate ? prod.expDate.split('T')[0] : '');
      setShelfLocation(prod.shelfLocation || '');
      setDescription(prod.description || '');
      setIsClearance(prod.isClearance || false);
      setClearanceDiscountPercent(prod.clearanceDiscountPercent || 20);
      setClearancePrice(prod.clearancePrice !== undefined ? prod.clearancePrice : '');
      setClearanceReason(prod.clearanceReason || '');
    } catch (err: any) {
      console.error('Failed to load product details', err);
      toast.error('Product not found or failed to load');
      navigate('/products');
    } finally {
      setPageLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
    if (isEditMode) {
      fetchProductDetails();
    }
  }, [id]);

  // Handle Inline Category Creation
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) {
      toast.warning('Please enter category name');
      return;
    }

    setIsSavingCategory(true);
    try {
      const res = await api.post<{ success: boolean; data: CategoryDto }>('/categories', {
        name: newCategoryName.trim(),
        description: newCategoryDesc.trim() || undefined,
      });

      const created = res.data.data;
      setCategories((prev) => [...prev, created]);
      setCategory(created._id);
      setNewCategoryName('');
      setNewCategoryDesc('');
      setShowInlineCategory(false);
      toast.success(`Category "${created.name}" created and selected!`, 'Category Added');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create category');
    } finally {
      setIsSavingCategory(false);
    }
  };

  // Auto-generate SKU helper
  const handleGenerateSku = () => {
    const prefix = brand
      ? brand.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'PRD')
      : 'PRD';
    const rand = Math.floor(1000 + Math.random() * 9000);
    setSku(`${prefix}-${rand}`);
    toast.info(`Generated barcode SKU: ${prefix}-${rand}`);
  };

  // Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.warning('Product name is required');
      return;
    }
    if (!sku.trim()) {
      toast.warning('SKU / Barcode is required');
      return;
    }
    if (!category) {
      toast.warning('Please select or create a category');
      return;
    }

    const numPurchase = Number(purchasePrice) || 0;
    const numSelling = Number(sellingPrice) || 0;
    const numStock = Number(stock) || 0;
    const numMinStock = Number(minStock) || 0;

    if (numSelling < 0 || numPurchase < 0) {
      toast.warning('Prices cannot be negative');
      return;
    }

    const payload = {
      name: name.trim(),
      brand: brand.trim() || undefined,
      sku: sku.trim().toUpperCase(),
      category,
      unit,
      purchasePrice: numPurchase,
      sellingPrice: numSelling,
      stock: numStock,
      minStock: numMinStock,
      batchNo: batchNo.trim() || undefined,
      mfgDate: mfgDate || undefined,
      expDate: expDate || undefined,
      shelfLocation: shelfLocation.trim() || undefined,
      description: description.trim() || undefined,
      isClearance,
      clearanceDiscountPercent: isClearance ? (Number(clearanceDiscountPercent) || undefined) : undefined,
      clearancePrice: isClearance ? (Number(clearancePrice) || undefined) : undefined,
      clearanceReason: isClearance ? (clearanceReason.trim() || undefined) : undefined,
    };

    setIsSubmitting(true);
    try {
      if (isEditMode) {
        await api.put(`/products/${id}`, payload);
        toast.success(`Product "${name}" updated successfully!`, 'Product Saved');
        navigate('/products');
      } else {
        await api.post('/products', payload);
        toast.success(`Product "${name}" added to master catalog!`, 'Product Created');
        if (createAnother) {
          // Reset form fields for rapid next entry
          setName('');
          setSku('');
          setStock(0);
          setBatchNo('');
          setExpDate('');
          setMfgDate('');
          setDescription('');
        } else {
          navigate('/products');
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save product');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Live Profit Margin Calculation
  const numSelling = Number(sellingPrice) || 0;
  const numPurchase = Number(purchasePrice) || 0;
  const profitMarkup = Math.max(0, numSelling - numPurchase);
  const profitMarginPercent =
    numSelling > 0 ? ((profitMarkup / numSelling) * 100).toFixed(1) : '0.0';

  // Expiry Days Calculation
  const getExpiryStatus = () => {
    if (!expDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(expDate);
    exp.setHours(0, 0, 0, 0);
    const diffTime = exp.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        label: `Expired ${Math.abs(diffDays)} days ago`,
        color: 'bg-rose-100 text-rose-800 border-rose-200',
        icon: <AlertCircle className="w-3.5 h-3.5 text-rose-600" />,
      };
    }
    if (diffDays <= 30) {
      return {
        label: `Expiring soon: ${diffDays} days left`,
        color: 'bg-amber-100 text-amber-800 border-amber-200',
        icon: <Clock className="w-3.5 h-3.5 text-amber-600" />,
      };
    }
    return {
      label: `Fresh: ${diffDays} days shelf-life`,
      color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
    };
  };

  const handleQuickExpiryPreset = (daysToAdd: number) => {
    const baseDate = mfgDate ? new Date(mfgDate) : new Date();
    const target = new Date(baseDate.getTime() + daysToAdd * 86400000);
    const yyyy = target.getFullYear();
    const mm = String(target.getMonth() + 1).padStart(2, '0');
    const dd = String(target.getDate()).padStart(2, '0');
    setExpDate(`${yyyy}-${mm}-${dd}`);
  };

  const expiryStatus = getExpiryStatus();

  if (pageLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-sm font-bold text-slate-700">Loading product details...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 animate-in fade-in duration-150">
      {/* Header & Back Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700 transition-colors mb-2 group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span>Back to Products & Inventory</span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold shadow-sm">
              <Boxes className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                {isEditMode ? `Edit Product: ${name || 'Product'}` : 'Add Master Product'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {isEditMode
                  ? 'Update retail specifications, wholesale costs, shelf dates, and pricing'
                  : 'Register a new retail product once in the master catalog with all supplier and expiry details'}
              </p>
            </div>
          </div>
        </div>

        {/* Top Guideline Pill */}
        <div className="hidden lg:flex items-center gap-2 p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200/60 max-w-sm text-[11px] text-emerald-900">
          <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>
            <strong>Master Catalog:</strong> Add product once. Quantity changes automatically when sold or restocked!
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* CARD 1: Basic Information */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Tag className="w-4 h-4 text-emerald-600" />
              Product Identification & Category
            </h2>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Step 1 of 4
            </span>
          </div>

          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Product Name */}
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  Product Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Fresh Fortified Soybean Oil 5L"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all placeholder:text-slate-400"
                />
              </div>

              {/* Company / Brand Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  Company / Brand Name
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Meghna Group (Fresh), Unilever, Pran"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all placeholder:text-slate-400"
                />
              </div>

              {/* SKU / Barcode */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Barcode className="w-3.5 h-3.5 text-slate-400" />
                    SKU / Barcode <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateSku}
                    className="text-[10px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-0.5"
                  >
                    <span>⚡ Auto-Generate</span>
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value.toUpperCase())}
                  placeholder="e.g. STAPLE-OIL-5L"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono font-bold text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all placeholder:text-slate-400"
                />
              </div>

              {/* Category with Inline Creator */}
              <div className="sm:col-span-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-slate-400" />
                    Category <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowInlineCategory(!showInlineCategory)}
                    className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 hover:underline"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>{showInlineCategory ? 'Close Category Form' : '+ New Category'}</span>
                  </button>
                </div>

                {/* Inline Category Creation Box */}
                {showInlineCategory && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 animate-in fade-in duration-150 space-y-3 mb-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-900 flex items-center gap-1">
                        <FolderPlus className="w-3.5 h-3.5 text-emerald-700" />
                        Quick Create Category
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowInlineCategory(false)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="New category name (e.g. Frozen Foods)"
                        className="w-full px-3 py-2 rounded-xl border border-emerald-200 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <input
                        type="text"
                        value={newCategoryDesc}
                        onChange={(e) => setNewCategoryDesc(e.target.value)}
                        placeholder="Optional description"
                        className="w-full px-3 py-2 rounded-xl border border-emerald-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleCreateCategory}
                        disabled={isSavingCategory || !newCategoryName.trim()}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 transition-all shadow-xs"
                      >
                        {isSavingCategory ? (
                          <>
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            <span>Adding...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Add & Select Category</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <select
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                >
                  <option value="" disabled>Select a category</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Unit */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Retail Measurement Unit <span className="text-rose-500">*</span>
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as ProductUnit)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                >
                  <option value="pcs">Pieces (pcs)</option>
                  <option value="kg">Kilogram (kg)</option>
                  <option value="litre">Litre (litre)</option>
                  <option value="packet">Packet (packet)</option>
                  <option value="gm">Gram (gm)</option>
                  <option value="box">Box (box)</option>
                </select>
              </div>

              {/* Shelf / Rack Location */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  Shelf / Rack Placement
                </label>
                <input
                  type="text"
                  value={shelfLocation}
                  onChange={(e) => setShelfLocation(e.target.value)}
                  placeholder="e.g. Aisle 2, Rack B-04"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>
        </div>

        {/* CARD 2: Pricing & Inventory */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              Pricing, Margins & Stock Levels
            </h2>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Step 2 of 4
            </span>
          </div>

          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Purchase Cost */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Wholesale Cost (৳) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={purchasePrice}
                  onChange={(e) =>
                    setPurchasePrice(e.target.value === '' ? '' : parseFloat(e.target.value) || 0)
                  }
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                />
                <p className="text-[11px] text-slate-400">Owner-confidential purchase price</p>
              </div>

              {/* Selling Price */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Selling Price (৳) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={sellingPrice}
                  onChange={(e) =>
                    setSellingPrice(e.target.value === '' ? '' : parseFloat(e.target.value) || 0)
                  }
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                />
                <p className="text-[11px] text-slate-400">Retail counter checkout price</p>
              </div>

              {/* Initial Stock */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  {isEditMode ? 'Current Stock' : 'Initial Stock Quantity'}{' '}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={stock}
                  onChange={(e) =>
                    setStock(e.target.value === '' ? '' : parseFloat(e.target.value) || 0)
                  }
                  placeholder="0"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                />
                <p className="text-[11px] text-slate-400">Units currently on shelf</p>
              </div>

              {/* Min Stock Alert Level */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Min Alert Threshold <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={minStock}
                  onChange={(e) =>
                    setMinStock(e.target.value === '' ? '' : parseInt(e.target.value) || 0)
                  }
                  placeholder="5"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                />
                <p className="text-[11px] text-slate-400">Triggers reorder warnings</p>
              </div>
            </div>

            {/* Live Profit Preview Box */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Estimated Profit Margin</h4>
                  <p className="text-[11px] text-slate-500">
                    Gross markup based on entered wholesale cost and selling price
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Markup</span>
                  <span className="text-sm font-black text-emerald-700">
                    ৳{profitMarkup.toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Margin</span>
                  <span className="text-sm font-black text-emerald-700">
                    +{profitMarginPercent}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CARD 3: Batch Number & FMCG Expiry Dates */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600" />
              Batch Number & Expiry Timeline
            </h2>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Step 3 of 4
            </span>
          </div>

          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Batch / Lot Number */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  Batch / Lot Number
                </label>
                <input
                  type="text"
                  value={batchNo}
                  onChange={(e) => setBatchNo(e.target.value.toUpperCase())}
                  placeholder="e.g. BATCH-2026-NOV"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono font-bold text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all placeholder:text-slate-400"
                />
              </div>

              {/* Manufacturing / Packing Date */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  Manufacture / Pack Date
                </label>
                <input
                  type="date"
                  value={mfgDate}
                  onChange={(e) => setMfgDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                />
              </div>

              {/* Expiry Date */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    Expiry Date
                  </label>
                  {expiryStatus && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${expiryStatus.color}`}
                    >
                      {expiryStatus.icon}
                      <span>{expiryStatus.label}</span>
                    </span>
                  )}
                </div>
                <input
                  type="date"
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                />
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.expiry.quickAddDays}:</span>
                  {[
                    { label: t.expiry.add7Days, days: 7 },
                    { label: t.expiry.add15Days, days: 15 },
                    { label: t.expiry.add1Month, days: 30 },
                    { label: t.expiry.add3Months, days: 90 },
                    { label: t.expiry.add6Months, days: 180 },
                    { label: t.expiry.add1Year, days: 365 },
                  ].map((preset) => (
                    <button
                      key={preset.days}
                      type="button"
                      onClick={() => handleQuickExpiryPreset(preset.days)}
                      className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CARD 3.5: Clearance Sale & Expiry Discount */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-amber-50/40">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-600" />
              {t.expiry.clearanceSale}
            </h2>
            <div className="flex items-center gap-2">
              <input
                id="clearanceSwitch"
                type="checkbox"
                checked={isClearance}
                onChange={(e) => {
                  setIsClearance(e.target.checked);
                  if (e.target.checked && !clearancePrice && numSelling > 0) {
                    setClearancePrice(Number((numSelling * 0.8).toFixed(2)));
                  }
                }}
                className="w-4 h-4 text-amber-600 rounded-sm border-slate-300 focus:ring-amber-500 cursor-pointer"
              />
              <label htmlFor="clearanceSwitch" className="text-xs font-bold text-slate-700 cursor-pointer">
                {isClearance ? 'Active' : 'Disabled'}
              </label>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <p className="text-xs text-slate-500">
              {t.expiry.subtitle}
            </p>

            {isClearance && (
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Discount Percent */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {t.expiry.clearanceDiscountPercent}
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={clearanceDiscountPercent}
                        onChange={(e) => {
                          const val = e.target.value === '' ? '' : Number(e.target.value);
                          setClearanceDiscountPercent(val);
                          if (typeof val === 'number' && numSelling > 0) {
                            setClearancePrice(Number((numSelling * (1 - val / 100)).toFixed(2)));
                          }
                        }}
                        placeholder="20"
                        className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-amber-500 outline-hidden"
                      />
                      <Percent className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  {/* Special Clearance Price */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {t.expiry.clearancePrice}
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={clearancePrice}
                        onChange={(e) => {
                          const val = e.target.value === '' ? '' : Number(e.target.value);
                          setClearancePrice(val);
                          if (typeof val === 'number' && numSelling > 0) {
                            setClearanceDiscountPercent(Number((((numSelling - val) / numSelling) * 100).toFixed(1)));
                          }
                        }}
                        placeholder="80.00"
                        className="w-full pl-7 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-emerald-700 focus:ring-2 focus:ring-amber-500 outline-hidden"
                      />
                      <span className="text-slate-400 font-bold absolute left-2.5 top-1/2 -translate-y-1/2 text-xs">৳</span>
                    </div>
                  </div>

                  {/* Reason / Promo Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {t.expiry.clearanceReason}
                    </label>
                    <input
                      type="text"
                      value={clearanceReason}
                      onChange={(e) => setClearanceReason(e.target.value)}
                      placeholder="e.g. Expiring in 7 days"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-amber-500 outline-hidden"
                    />
                  </div>
                </div>

                {numSelling > 0 && typeof clearancePrice === 'number' && (
                  <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/80 flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">Regular: <s className="text-slate-400">৳{numSelling.toFixed(2)}</s></span>
                    <span className="font-extrabold text-amber-800">Clearance: ৳{clearancePrice.toFixed(2)} (-{clearanceDiscountPercent}%)</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* CARD 4: Description & Handling Notes */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-600" />
              Description & Storage Specifications
            </h2>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Step 4 of 4
            </span>
          </div>

          <div className="p-6">
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Keep stored in a cool and dry place away from direct sunlight. High-demand grocery item."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all resize-none placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Bottom Actions Bar */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            {!isEditMode && (
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 select-none">
                <input
                  type="checkbox"
                  checked={createAnother}
                  onChange={(e) => setCreateAnother(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>Create another product immediately after saving</span>
              </label>
            )}
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving Product...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>{isEditMode ? 'Update Product' : 'Save Master Product'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ProductFormPage;

