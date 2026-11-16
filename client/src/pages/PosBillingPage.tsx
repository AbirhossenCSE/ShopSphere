import React, { useEffect, useState, useRef, useMemo } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import {
  ProductDto,
  CategoryDto,
  SaleDto,
  PaymentMethod,
  CustomerDto,
} from '@shopsphere/shared';
import { PrintReceiptModal } from '../components/PrintReceiptModal';
import { RestockRequestModal } from '../components/RestockRequestModal';
import { ReturnRefundModal } from '../components/ReturnRefundModal';
import {
  ShoppingCart,
  Search,
  Barcode,
  Plus,
  Minus,
  Trash2,
  DollarSign,
  CreditCard,
  Smartphone,
  Wallet,
  Receipt,
  RotateCcw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  X,
  History,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Printer,
  Boxes,
  PackagePlus,
  Phone,
  Percent,
  Star,
  UserPlus,
  UserCheck,
  Award,
  Flame,
} from 'lucide-react';

interface CartItem {
  product: ProductDto;
  qty: number;
  unitPrice: number;
  subtotal: number;
}

export const PosBillingPage: React.FC = () => {
  const { user, isOwner } = useAuth();
  const { toast } = useToast();
  const { t, formatCurrency, formatNumber } = useLanguage();

  // Catalog State
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState<CustomerDto | null>(null);
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [isSearchingCustomer, setIsSearchingCustomer] = useState<boolean>(false);
  const [customerNotFound, setCustomerNotFound] = useState<boolean>(false);
  const [pointsRedeemed, setPointsRedeemed] = useState<number>(0);
  const [isQuickRegisterOpen, setIsQuickRegisterOpen] = useState<boolean>(false);
  const [quickCustomerName, setQuickCustomerName] = useState<string>('');
  const [isRegisteringCustomer, setIsRegisteringCustomer] = useState<boolean>(false);
  const [discountType, setDiscountType] = useState<'flat' | 'percent'>('flat');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Completed Sale & Modal
  const [completedSale, setCompletedSale] = useState<SaleDto | null>(null);

  // Recent Sales State & Drawer
  const [isRecentSalesOpen, setIsRecentSalesOpen] = useState<boolean>(false);
  const [recentSales, setRecentSales] = useState<SaleDto[]>([]);
  const [loadingRecent, setLoadingRecent] = useState<boolean>(false);
  const [recentSearchQuery, setRecentSearchQuery] = useState<string>('');

  // Void Sale Modal (Owner only)
  const [voidingSale, setVoidingSale] = useState<SaleDto | null>(null);
  const [returningSale, setReturningSale] = useState<SaleDto | null>(null);
  const [voidReason, setVoidReason] = useState<string>('');
  const [voidLoading, setVoidLoading] = useState<boolean>(false);

  // Restock Request Modal
  const [isRestockModalOpen, setIsRestockModalOpen] = useState<boolean>(false);
  const [requestingProduct, setRequestingProduct] = useState<ProductDto | null>(null);

  // Ref for auto-focusing search bar
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Fetch initial products and categories
  const fetchData = async () => {
    try {
      setLoadingProducts(true);
      const [prodRes, catRes] = await Promise.all([
        api.get('/products', { params: { limit: 150 } }),
        api.get('/categories'),
      ]);
      setProducts(prodRes.data.data.items || []);
      setCategories(catRes.data.data || []);
    } catch (err: any) {
      console.error('Failed to load POS catalog', err);
      setErrorMessage('Failed to load product catalog. Please refresh.');
    } finally {
      setLoadingProducts(false);
    }
  };

  // Fetch today's counter sales (supports search by phone number or invoice number)
  const fetchRecentSales = async (query?: string) => {
    try {
      setLoadingRecent(true);
      const params: any = { limit: 50 };
      const q = (query !== undefined ? query : recentSearchQuery).trim();
      if (q) {
        params.q = q;
      }
      const res = await api.get('/sales', { params });
      setRecentSales(res.data.data.items || []);
    } catch (err) {
      console.error('Failed to load recent sales', err);
    } finally {
      setLoadingRecent(false);
    }
  };

  // Debounced search for recent sales drawer
  useEffect(() => {
    if (!isRecentSalesOpen) return;
    const timer = setTimeout(() => {
      fetchRecentSales(recentSearchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [recentSearchQuery, isRecentSalesOpen]);

  useEffect(() => {
    fetchData();
    fetchRecentSales();
    searchInputRef.current?.focus();
  }, []);

  // Filter products by category and search query
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.isActive) return false;
      const matchesCategory =
        selectedCategory === 'all' ||
        (typeof p.category === 'object' && (p.category as any)._id === selectedCategory) ||
        p.category === selectedCategory;

      if (!matchesCategory) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  // Cart Calculations
  const subtotal = useMemo(() => {
    return Number(cart.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2));
  }, [cart]);

  const effectiveDiscount = useMemo(() => {
    if (discountType === 'percent') {
      const calculated = (subtotal * (discountValue || 0)) / 100;
      return Number(Math.min(calculated, subtotal).toFixed(2));
    }
    return Number(Math.min(discountValue || 0, subtotal).toFixed(2));
  }, [discountType, discountValue, subtotal]);

  // Loyalty Points: 1 point = ৳1 discount
  const maxRedeemablePoints = useMemo(() => {
    if (!customer || !customer.points) return 0;
    const remainingBill = Math.max(0, subtotal - effectiveDiscount);
    return Math.min(customer.points, Math.floor(remainingBill));
  }, [customer, subtotal, effectiveDiscount]);

  const effectivePointsDiscount = useMemo(() => {
    return Math.min(pointsRedeemed, maxRedeemablePoints);
  }, [pointsRedeemed, maxRedeemablePoints]);

  const grandTotal = useMemo(() => {
    return Number(Math.max(0, subtotal - effectiveDiscount - effectivePointsDiscount).toFixed(2));
  }, [subtotal, effectiveDiscount, effectivePointsDiscount]);

  // Points to be earned on this bill: 1 pt per ৳100 of grandTotal
  const pointsToEarn = useMemo(() => {
    if (!customer) return 0;
    return Math.floor(grandTotal / 100);
  }, [customer, grandTotal]);

  // Customer lookup by phone
  useEffect(() => {
    const cleaned = customerPhone.trim();
    if (cleaned.length < 6) {
      setCustomer(null);
      setCustomerNotFound(false);
      setPointsRedeemed(0);
      setIsQuickRegisterOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSearchingCustomer(true);
        const res = await api.get(`/customers/by-phone/${encodeURIComponent(cleaned)}`);
        if (res.data?.data) {
          setCustomer(res.data.data);
          setCustomerNotFound(false);
          setIsQuickRegisterOpen(false);
        } else {
          setCustomer(null);
          setCustomerNotFound(true);
          setPointsRedeemed(0);
        }
      } catch (err: any) {
        if (err.response?.status === 404) {
          setCustomer(null);
          setCustomerNotFound(true);
          setPointsRedeemed(0);
        }
      } finally {
        setIsSearchingCustomer(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [customerPhone]);

  const handleQuickRegister = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!quickCustomerName.trim() || !customerPhone.trim()) {
      toast.error('Customer name and phone are required', 'Registration');
      return;
    }

    try {
      setIsRegisteringCustomer(true);
      const res = await api.post('/customers', {
        name: quickCustomerName.trim(),
        phone: customerPhone.trim(),
      });
      const newCust: CustomerDto = res.data.data;
      setCustomer(newCust);
      setCustomerNotFound(false);
      setIsQuickRegisterOpen(false);
      setQuickCustomerName('');
      toast.success(`Customer ${newCust.name} registered and attached!`, 'Success');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to register customer', 'Error');
    } finally {
      setIsRegisteringCustomer(false);
    }
  };

  const handleDiscountTypeChange = (type: 'flat' | 'percent') => {
    setDiscountType(type);
    if (type === 'percent' && discountValue > 100) {
      setDiscountValue(100);
    }
  };

  const changeAmount = useMemo(() => {
    return Number(Math.max(0, paidAmount - grandTotal).toFixed(2));
  }, [paidAmount, grandTotal]);

  const isPaidSufficient = paidAmount >= grandTotal && grandTotal > 0;

  // Auto-set paid amount when digital payment selected or grand total changes
  useEffect(() => {
    if (paymentMethod !== 'cash') {
      setPaidAmount(grandTotal);
    }
  }, [paymentMethod, grandTotal]);

  // Add product to cart
  const handleAddToCart = (product: ProductDto, qtyToAdd: number = 1) => {
    setErrorMessage(null);

    if (product.stock <= 0) {
      setErrorMessage(`"${product.name}" is out of stock!`);
      return;
    }

    // Check expiry
    if (product.expDate) {
      const exp = new Date(product.expDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (exp.getTime() < today.getTime()) {
        toast.warning(t.expiry.posExpiredWarning, 'EXPIRED PRODUCT ALERT');
      }
    }

    const effectivePrice = (product.isClearance && product.clearancePrice && product.clearancePrice > 0)
      ? product.clearancePrice
      : (product.isClearance && product.clearanceDiscountPercent && product.clearanceDiscountPercent > 0)
        ? Number((product.sellingPrice * (1 - product.clearanceDiscountPercent / 100)).toFixed(2))
        : product.sellingPrice;

    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((it) => it.product._id === product._id);

      if (existingIndex > -1) {
        const existingItem = prevCart[existingIndex];
        const newQty = existingItem.qty + qtyToAdd;

        if (newQty > product.stock) {
          setErrorMessage(
            `Cannot add more than available stock (${product.stock} ${product.unit}) for "${product.name}".`
          );
          return prevCart;
        }

        const updated = [...prevCart];
        updated[existingIndex] = {
          ...existingItem,
          qty: newQty,
          subtotal: Number((newQty * existingItem.unitPrice).toFixed(2)),
        };
        return updated;
      } else {
        const initialQty = Math.min(qtyToAdd, product.stock);
        return [
          ...prevCart,
          {
            product,
            qty: initialQty,
            unitPrice: effectivePrice,
            subtotal: Number((initialQty * effectivePrice).toFixed(2)),
          },
        ];
      }
    });

    // Clear search and refocus for next scan
    setSearchQuery('');
    searchInputRef.current?.focus();
  };

  // Update item quantity in cart
  const handleUpdateQty = (productId: string, newQty: number) => {
    setErrorMessage(null);

    setCart((prevCart) => {
      const target = prevCart.find((it) => it.product._id === productId);
      if (!target) return prevCart;

      if (newQty <= 0) {
        return prevCart.filter((it) => it.product._id !== productId);
      }

      if (newQty > target.product.stock) {
        setErrorMessage(
          `Only ${target.product.stock} ${target.product.unit} available for "${target.product.name}".`
        );
        newQty = target.product.stock;
      }

      return prevCart.map((it) =>
        it.product._id === productId
          ? {
              ...it,
              qty: newQty,
              subtotal: Number((newQty * it.unitPrice).toFixed(2)),
            }
          : it
      );
    });
  };

  // Remove item from cart
  const handleRemoveFromCart = (productId: string) => {
    setCart((prev) => prev.filter((it) => it.product._id !== productId));
  };

  // Clear entire cart
  const handleClearCart = () => {
    setCart([]);
    setCustomer(null);
    setCustomerPhone('');
    setCustomerNotFound(false);
    setPointsRedeemed(0);
    setIsQuickRegisterOpen(false);
    setDiscountValue(0);
    setPaidAmount(0);
    setErrorMessage(null);
    searchInputRef.current?.focus();
  };

  // Handle barcode scanner Enter press
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const q = searchQuery.trim().toLowerCase();
      if (!q) return;

      // 1. Look for exact SKU / Barcode match first
      const exactMatch = products.find(
        (p) => p.sku.toLowerCase() === q && p.isActive
      );
      if (exactMatch) {
        handleAddToCart(exactMatch, 1);
        return;
      }

      // 2. If single product matches query
      if (filteredProducts.length === 1) {
        handleAddToCart(filteredProducts[0], 1);
        return;
      }
    }
  };

  // Keyboard shortcut listener (F9 for Charge, F2 for Search)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // F2 to focus search
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }

      // F9 to complete sale
      if (e.key === 'F9' && cart.length > 0 && isPaidSufficient && !isProcessing) {
        e.preventDefault();
        handleCompleteSale();
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [cart, isPaidSufficient, isProcessing, paidAmount, grandTotal, effectiveDiscount, effectivePointsDiscount, discountType, discountValue, paymentMethod, customerPhone, customer]);

  // Complete Sale & Checkout
  const handleCompleteSale = async () => {
    if (cart.length === 0) {
      setErrorMessage('Please add items to cart before completing sale.');
      return;
    }

    if (paidAmount < grandTotal) {
      setErrorMessage(
        `Paid amount (৳${paidAmount}) is less than total bill (৳${grandTotal}).`
      );
      return;
    }

    try {
      setIsProcessing(true);
      setErrorMessage(null);

      const payload = {
        items: cart.map((it) => ({
          productId: it.product._id,
          qty: it.qty,
        })),
        customerId: customer?._id || undefined,
        customerPhone: customerPhone.trim() || undefined,
        customerName: customer?.name || undefined,
        discount: effectiveDiscount,
        discountType,
        discountValue,
        pointsRedeemed: effectivePointsDiscount,
        paymentMethod,
        paidAmount,
      };

      const res = await api.post('/sales', payload);
      const createdSale: SaleDto = res.data.data;

      // Open print receipt modal
      setCompletedSale(createdSale);
      toast.success(`Invoice ${createdSale.invoiceNo} billed successfully!`, 'Sale Completed');

      // Refresh product stock in local state
      fetchData();
      fetchRecentSales();

      // Reset cart & customer
      setCart([]);
      setCustomer(null);
      setCustomerPhone('');
      setCustomerNotFound(false);
      setPointsRedeemed(0);
      setIsQuickRegisterOpen(false);
      setDiscountValue(0);
      setPaidAmount(0);
    } catch (err: any) {
      console.error('Checkout error', err);
      const msg = err.response?.data?.message || 'Failed to complete sale. Please retry.';
      setErrorMessage(msg);
      toast.error(msg, 'Checkout Failed');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle Void Sale (Owner only)
  const handleConfirmVoid = async () => {
    if (!voidingSale || !voidReason.trim()) return;

    try {
      setVoidLoading(true);
      await api.post(`/sales/${voidingSale._id}/void`, { reason: voidReason.trim() });
      toast.success(`Sale ${voidingSale.invoiceNo} voided and stock restored!`, 'Sale Voided');
      setVoidingSale(null);
      setVoidReason('');
      fetchRecentSales();
      fetchData(); // Refresh stock restored
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to void sale';
      toast.error(msg, 'Void Failed');
    } finally {
      setVoidLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] overflow-hidden bg-slate-100">
      {/* ========================================================================= */}
      {/* TOP COUNTER STATUS BAR                                                    */}
      {/* ========================================================================= */}
      <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between shadow-xs z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold shadow-sm">
            <ShoppingCart className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm text-slate-900 tracking-tight">
                POS Billing Counter
              </span>
              <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                Live
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              Cashier: <strong className="text-slate-800">{user?.name}</strong> ({user?.role})
            </p>
          </div>
        </div>

        {/* Shortcuts & Action Controls */}
        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-2 text-xs text-slate-400 font-medium">
            <span className="bg-slate-100 px-2 py-1 rounded text-[11px] font-mono text-slate-600">
              [F2] Search
            </span>
            <span className="bg-slate-100 px-2 py-1 rounded text-[11px] font-mono text-slate-600">
              [Enter] Add Scan
            </span>
            <span className="bg-emerald-50 px-2 py-1 rounded text-[11px] font-mono text-emerald-800 font-bold">
              [F9] Complete Bill
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsRecentSalesOpen(true);
              fetchRecentSales();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
          >
            <History className="w-3.5 h-3.5 text-slate-500" />
            <span>{t.pos.recentReceipts}</span>
            {recentSales.length > 0 && (
              <span className="bg-emerald-600 text-white text-[10px] px-1.5 py-0.2 rounded-full font-black">
                {formatNumber(recentSales.length)}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Error Notification Alert */}
      {errorMessage && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-2 flex items-center justify-between text-xs text-rose-800 font-semibold animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-rose-600 hover:text-rose-800 p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MAIN TWO-PANEL SPLIT VIEW                                                 */}
      {/* ========================================================================= */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        {/* ======================================================================= */}
        {/* LEFT PANEL: PRODUCT SEARCH, CATEGORY PILLS & FAST CATALOG GRID          */}
        {/* ======================================================================= */}
        <div className="flex-1 flex flex-col min-w-0 border-r border-slate-200 bg-slate-50/50 overflow-hidden">
          {/* Barcode & Search Input Bar */}
          <div className="p-3 bg-white border-b border-slate-200">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder={t.pos.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all placeholder:text-slate-400"
              />
              <Barcode className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto pb-1 scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  selectedCategory === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t.nav.allProducts} ({formatNumber(products.length)})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => setSelectedCategory(cat._id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    selectedCategory === cat._id
                      ? 'bg-emerald-600 text-white font-bold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Products Grid */}
          <div className="flex-1 p-3 overflow-y-auto">
            {loadingProducts ? (
              <div className="h-64 flex flex-col items-center justify-center text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-emerald-500 border-t-transparent"></div>
                <p className="mt-2 text-xs font-bold text-slate-500">Loading catalog...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center p-6">
                <Boxes className="w-10 h-10 text-slate-300 mb-2" />
                <p className="text-sm font-bold text-slate-700">No matching products found</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Check your search query or clear the filter.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
                {filteredProducts.map((product) => {
                  const isOutOfStock = product.stock <= 0;
                  const isLowStock = product.stock > 0 && product.stock <= (product.minStock || 5);
                  const inCartItem = cart.find((it) => it.product._id === product._id);
                  const isClearance = product.isClearance === true;
                  const effectivePrice = isClearance
                    ? (product.clearancePrice && product.clearancePrice > 0
                        ? product.clearancePrice
                        : product.clearanceDiscountPercent && product.clearanceDiscountPercent > 0
                        ? Number((product.sellingPrice * (1 - product.clearanceDiscountPercent / 100)).toFixed(2))
                        : product.sellingPrice)
                    : product.sellingPrice;
                  const daysRemaining = product.expDate
                    ? Math.ceil((new Date(product.expDate).getTime() - new Date().setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24))
                    : null;

                  return (
                    <button
                      key={product._id}
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => handleAddToCart(product, 1)}
                      className={`text-left p-3 rounded-2xl border transition-all flex flex-col justify-between relative group ${
                        isOutOfStock
                          ? 'bg-slate-100/70 border-slate-200 opacity-60 cursor-not-allowed'
                          : inCartItem
                          ? 'bg-emerald-50/50 border-emerald-300 shadow-xs hover:border-emerald-500'
                          : 'bg-white border-slate-200 hover:border-emerald-400 hover:shadow-sm'
                      }`}
                    >
                      {/* Cart Quantity Badge */}
                      {inCartItem && (
                        <span className="absolute top-2 right-2 bg-emerald-600 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow-xs">
                          {inCartItem.qty}
                        </span>
                      )}

                      <div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 uppercase tracking-tight">
                          <span>{product.sku}</span>
                          {daysRemaining !== null && (
                            daysRemaining < 0 ? (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-rose-100 text-rose-700">
                                EXPIRED
                              </span>
                            ) : daysRemaining <= 7 ? (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-rose-50 text-rose-600 border border-rose-200">
                                ⚠️ {daysRemaining}d
                              </span>
                            ) : daysRemaining <= 15 ? (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                ⏳ {daysRemaining}d
                              </span>
                            ) : null
                          )}
                        </div>
                        <h4 className="font-extrabold text-xs text-slate-900 mt-1 line-clamp-2 leading-tight">
                          {product.name}
                        </h4>
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                        <div>
                          {isClearance ? (
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs line-through text-slate-400 font-bold">
                                  ৳{product.sellingPrice.toFixed(0)}
                                </span>
                                <span className="text-sm font-black text-rose-600">
                                  ৳{effectivePrice.toFixed(2)}
                                </span>
                              </div>
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold text-amber-700 bg-amber-100 px-1 py-0.2 rounded mt-0.5">
                                🔥 {product.clearanceDiscountPercent || Math.round(((product.sellingPrice - effectivePrice) / product.sellingPrice) * 100)}% OFF
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm font-black text-slate-900">
                              ৳{product.sellingPrice.toFixed(2)}
                            </span>
                          )}
                        </div>

                        {isOutOfStock ? (
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              setRequestingProduct(product);
                              setIsRestockModalOpen(true);
                            }}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 flex items-center gap-1 cursor-pointer transition-colors"
                            title="Request Owner to Restock Product"
                          >
                            <PackagePlus className="w-3 h-3 text-amber-700" />
                            <span>Request Stock</span>
                          </span>
                        ) : (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                              isLowStock
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {product.stock} {product.unit}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ======================================================================= */}
        {/* RIGHT PANEL: LIVE CART, DISCOUNT, CASH TENDER & CHANGE CALCULATOR       */}
        {/* ======================================================================= */}
        <div className="w-full lg:w-[420px] xl:w-[460px] bg-white flex flex-col justify-between overflow-hidden shadow-lg z-20">
          {/* Cart Header */}
          <div className="p-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-600" />
              <h3 className="font-extrabold text-sm text-slate-900">
                {t.pos.currentCart} ({formatNumber(cart.length)} {t.common.items})
              </h3>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={handleClearCart}
                className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 hover:bg-rose-50 px-2 py-1 rounded-lg transition-colors"
                title="Clear entire cart"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.pos.clearCart}</span>
              </button>
            )}
          </div>

          {/* Customer Profile & Loyalty Bar */}
          <div className="p-2.5 bg-slate-50/90 border-b border-slate-200/80 space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-500 flex items-center justify-center shrink-0">
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
              </div>
              <div className="flex-1 relative">
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder={t.pos.customerPhonePlaceholder}
                  className="w-full bg-white border border-slate-200 rounded-lg pl-2.5 pr-7 py-1 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium transition-all"
                />
                {isSearchingCustomer && (
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                )}
                {!isSearchingCustomer && customerPhone && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomer(null);
                      setCustomerPhone('');
                      setCustomerNotFound(false);
                      setPointsRedeemed(0);
                      setIsQuickRegisterOpen(false);
                    }}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                    title="Clear customer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Attached Customer Profile Card */}
            {customer && (
              <div className="bg-white border border-purple-200 rounded-xl p-2 flex items-center justify-between gap-2 shadow-xs animate-in fade-in slide-in-from-top-1">
                <div className="min-w-0 flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs shrink-0">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-xs text-slate-900 truncate">
                        {customer.name}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full uppercase bg-purple-50 text-purple-700 border border-purple-200">
                        {customer.tier}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-black text-amber-700">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-500 shrink-0" />
                      <span>{formatNumber(customer.points)} {t.customers.points}</span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        (= ৳{customer.points})
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCustomer(null);
                    setCustomerPhone('');
                    setPointsRedeemed(0);
                  }}
                  className="text-[10px] text-slate-400 hover:text-rose-600 font-bold px-1.5 py-0.5 rounded hover:bg-rose-50 transition-colors"
                >
                  {t.pos.detachCustomer}
                </button>
              </div>
            )}

            {/* Unregistered Customer Prompt */}
            {!customer && customerNotFound && customerPhone.trim().length >= 6 && !isQuickRegisterOpen && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-2 flex items-center justify-between gap-2 text-xs text-amber-800 animate-in fade-in">
                <span className="text-[11px] font-medium truncate">
                  {t.pos.newCustomerPrompt}
                </span>
                <button
                  type="button"
                  onClick={() => setIsQuickRegisterOpen(true)}
                  className="text-[11px] font-black bg-amber-600 hover:bg-amber-700 text-white px-2 py-0.5 rounded-lg shrink-0 flex items-center gap-1 shadow-xs cursor-pointer"
                >
                  <UserPlus className="w-3 h-3" />
                  <span>+ {t.pos.quickRegisterCustomer}</span>
                </button>
              </div>
            )}

            {/* Inline Quick Register Mini Form */}
            {!customer && isQuickRegisterOpen && (
              <form onSubmit={handleQuickRegister} className="bg-white border border-purple-200 rounded-xl p-2.5 space-y-2 animate-in fade-in slide-in-from-top-1 shadow-xs">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span className="flex items-center gap-1 text-purple-700">
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{t.pos.quickRegisterCustomer}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsQuickRegisterOpen(false)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <input
                  type="text"
                  autoFocus
                  required
                  placeholder="Customer Full Name (e.g. Abir Hossen)"
                  value={quickCustomerName}
                  onChange={(e) => setQuickCustomerName(e.target.value)}
                  className="w-full px-2.5 py-1 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 font-medium"
                />

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[10px] text-slate-500 font-mono">
                    Phone: {customerPhone}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsQuickRegisterOpen(false)}
                      className="px-2 py-0.5 text-[11px] text-slate-500 hover:text-slate-700"
                    >
                      {t.common.cancel}
                    </button>
                    <button
                      type="submit"
                      disabled={isRegisteringCustomer}
                      className="px-2.5 py-1 bg-purple-700 hover:bg-purple-800 text-white text-[11px] font-bold rounded-lg shadow-xs disabled:opacity-50"
                    >
                      {isRegisteringCustomer ? t.common.loading : 'Save & Attach'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>

          {/* Cart Line Items (Scrollable) */}
          <div className="flex-1 p-3 overflow-y-auto divide-y divide-slate-100">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                <ShoppingCart className="w-12 h-12 text-slate-200 mb-2" />
                <p className="text-sm font-bold text-slate-600">Cart is empty</p>
                <p className="text-xs mt-1 max-w-[240px]">
                  Scan a barcode or click products from the catalog to add items to this bill.
                </p>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.product._id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h5 className="font-extrabold text-xs text-slate-900 truncate flex items-center gap-1.5">
                      <span>{item.product.name}</span>
                      {item.product.isClearance && (
                        <span className="text-[9px] font-black bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded shrink-0">
                          🔥 Clearance
                        </span>
                      )}
                    </h5>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      {item.product.isClearance && item.unitPrice < item.product.sellingPrice ? (
                        <>
                          <s className="text-slate-400 text-[10px]">৳{item.product.sellingPrice.toFixed(0)}</s>
                          <span className="text-rose-600 font-bold">৳{item.unitPrice.toFixed(2)}</span>
                        </>
                      ) : (
                        <span>৳{item.unitPrice.toFixed(2)}</span>
                      )}
                      <span>/</span>
                      <span className="text-slate-400">{item.product.unit}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-[10px] text-slate-400">
                        max: {item.product.stock}
                      </span>
                    </div>
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleUpdateQty(item.product._id, item.qty - 1)}
                      className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      type="number"
                      min="1"
                      max={item.product.stock}
                      value={item.qty}
                      onChange={(e) =>
                        handleUpdateQty(item.product._id, parseFloat(e.target.value) || 0)
                      }
                      className="w-10 text-center font-extrabold text-xs text-slate-900 py-1 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleUpdateQty(item.product._id, item.qty + 1)}
                      className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Line Total */}
                  <div className="text-right min-w-[70px]">
                    <div className="font-black text-xs text-slate-900">
                      ৳{item.subtotal.toFixed(2)}
                    </div>
                  </div>

                  {/* Delete Item */}
                  <button
                    type="button"
                    onClick={() => handleRemoveFromCart(item.product._id)}
                    className="text-slate-300 hover:text-rose-600 p-1 rounded transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* ===================================================================== */}
          {/* BOTTOM CHECKOUT SECTION (BILL SUMMARY, TENDER, CHANGE CALCULATOR)     */}
          {/* ===================================================================== */}
          <div className="p-3.5 bg-slate-50 border-t border-slate-200 space-y-3">
            {/* Bill Summary Rows */}
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600 font-semibold">
                <span>{t.pos.subtotal}:</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>

              {/* Discount Input with Dual Mode (% or Flat ৳) */}
              <div className="flex items-center justify-between text-slate-700 font-semibold gap-2">
                <div className="flex items-center gap-2">
                  <span>{t.common.discount}:</span>
                  <div className="inline-flex items-center bg-slate-200/80 p-0.5 rounded-lg text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => handleDiscountTypeChange('flat')}
                      className={`px-2 py-0.5 rounded-md transition-all ${
                        discountType === 'flat'
                          ? 'bg-white text-emerald-800 shadow-xs font-black'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      ৳ Flat
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDiscountTypeChange('percent')}
                      className={`px-2 py-0.5 rounded-md transition-all ${
                        discountType === 'percent'
                          ? 'bg-white text-emerald-800 shadow-xs font-black'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      % Percent
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-emerald-700 font-bold text-xs">
                    {discountType === 'flat' ? '-৳' : '%'}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    max={discountType === 'percent' ? 100 : subtotal}
                    value={discountValue || ''}
                    placeholder="0"
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) || 0;
                      if (discountType === 'percent') {
                        setDiscountValue(Math.min(100, Math.max(0, val)));
                      } else {
                        setDiscountValue(Math.min(subtotal, Math.max(0, val)));
                      }
                    }}
                    className="w-16 px-2 py-0.5 text-right font-bold text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  {discountType === 'percent' && discountValue > 0 && (
                    <span className="text-[11px] text-emerald-700 font-bold whitespace-nowrap">
                      (-{formatCurrency(effectiveDiscount)})
                    </span>
                  )}
                </div>
              </div>

              {/* Loyalty Points Redemption (if customer attached and has points) */}
              {customer && customer.points > 0 && (
                <div className="flex items-center justify-between text-slate-700 font-semibold gap-2 py-1 px-2 bg-purple-50/70 border border-purple-200/60 rounded-xl">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 shrink-0" />
                    <span className="text-[11px] font-bold text-purple-900 truncate">
                      {t.pos.redeemPoints}:
                    </span>
                    <span className="text-[10px] text-purple-600 font-bold shrink-0">
                      (Max: {maxRedeemablePoints} pts)
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPointsRedeemed(maxRedeemablePoints)}
                      className="px-1.5 py-0.5 rounded bg-purple-200/80 hover:bg-purple-300 text-purple-900 font-extrabold text-[10px] transition-colors"
                      title="Redeem maximum available points"
                    >
                      {t.pos.maxRedeem}
                    </button>
                    <input
                      type="number"
                      min="0"
                      max={maxRedeemablePoints}
                      value={pointsRedeemed || ''}
                      placeholder="0"
                      onChange={(e) => {
                        const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                        setPointsRedeemed(Math.min(val, maxRedeemablePoints));
                      }}
                      className="w-16 px-2 py-0.5 text-right font-black text-xs bg-white border border-purple-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 text-purple-900"
                    />
                    {effectivePointsDiscount > 0 && (
                      <span className="text-[11px] text-purple-700 font-black whitespace-nowrap">
                        (-{formatCurrency(effectivePointsDiscount)})
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Grand Total Display */}
              <div className="flex justify-between items-center pt-1.5 border-t border-slate-200">
                <span className="text-sm font-black text-slate-900 uppercase">
                  {t.pos.grandTotal}:
                </span>
                <span className="text-2xl font-black text-emerald-800 tracking-tight">
                  {formatCurrency(grandTotal)}
                </span>
              </div>

              {/* Loyalty Points Earning Notice */}
              {customer && (
                <div className="flex items-center justify-between text-[11px] font-bold text-purple-700 bg-purple-50/50 px-2 py-1 rounded-lg border border-purple-100">
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                    <span>{t.pos.pointsEarnedThisBill}:</span>
                  </span>
                  <span className="font-extrabold text-purple-900">
                    +{formatNumber(pointsToEarn)} pts
                  </span>
                </div>
              )}
            </div>

            {/* Payment Method Selector */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                {t.pos.paymentMethod}
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center gap-1 border transition-all ${
                    paymentMethod === 'cash'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>{t.pos.cash}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center gap-1 border transition-all ${
                    paymentMethod === 'card'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>{t.pos.card}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('bkash')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center gap-1 border transition-all ${
                    paymentMethod === 'bkash'
                      ? 'bg-pink-600 text-white border-pink-600 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>bKash</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('nagad')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center gap-1 border transition-all ${
                    paymentMethod === 'nagad'
                      ? 'bg-orange-600 text-white border-orange-600 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>Nagad</span>
                </button>
              </div>
            </div>

            {/* Cash Tender & Change Return Calculator */}
            {paymentMethod === 'cash' && (
              <div className="space-y-2 pt-1 border-t border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-700">
                    {t.pos.paidAmount} (৳):
                  </label>
                  <div className="relative w-36">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      ৳
                    </span>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={paidAmount || ''}
                      placeholder={grandTotal.toString()}
                      onChange={(e) => setPaidAmount(parseFloat(e.target.value) || 0)}
                      className="w-full pl-6 pr-2.5 py-1.5 text-right font-black text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                    />
                  </div>
                </div>

                {/* Quick Denominations */}
                <div className="flex items-center gap-1 justify-end flex-wrap">
                  <button
                    type="button"
                    onClick={() => setPaidAmount(grandTotal)}
                    className="text-[10px] font-bold bg-white hover:bg-slate-200 border border-slate-200 px-2 py-0.5 rounded-lg text-slate-700"
                  >
                    Exact ({formatCurrency(grandTotal)})
                  </button>
                  {[50, 100, 500, 1000].map((denom) => (
                    <button
                      key={denom}
                      type="button"
                      onClick={() => setPaidAmount((prev) => prev + denom)}
                      className="text-[10px] font-bold bg-white hover:bg-slate-200 border border-slate-200 px-1.5 py-0.5 rounded-lg text-slate-700"
                    >
                      +{formatNumber(denom)}
                    </button>
                  ))}
                </div>

                {/* Change Return Card */}
                <div
                  className={`p-2.5 rounded-xl border flex items-center justify-between text-xs font-bold transition-all ${
                    isPaidSufficient
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : paidAmount > 0
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-slate-100 border-slate-200 text-slate-600'
                  }`}
                >
                  <span>
                    {isPaidSufficient
                      ? `${t.pos.changeDue}:`
                      : paidAmount > 0
                      ? `${t.common.due}:`
                      : `${t.pos.paidAmount}:`}
                  </span>
                  <span className="text-base font-black">
                    {formatCurrency(isPaidSufficient ? changeAmount : grandTotal - paidAmount)}
                  </span>
                </div>
              </div>
            )}

            {/* Primary Charge / Complete Sale Button */}
            <button
              type="button"
              disabled={cart.length === 0 || !isPaidSufficient || isProcessing}
              onClick={handleCompleteSale}
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-extrabold rounded-2xl shadow-lg shadow-emerald-600/20 text-sm flex items-center justify-center gap-2 transition-all"
            >
              <Printer className="w-4 h-4" />
              <span>
                {isProcessing
                  ? t.common.loading
                  : `${t.pos.completeSale} (${formatCurrency(grandTotal)}) [F9]`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* THERMAL PRINTABLE RECEIPT MODAL                                           */}
      {/* ========================================================================= */}
      {completedSale && (
        <PrintReceiptModal
          sale={completedSale}
          onClose={() => setCompletedSale(null)}
          onNewSale={() => {
            setCompletedSale(null);
            handleClearCart();
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* RECENT SALES DRAWER / HISTORY MODAL                                       */}
      {/* ========================================================================= */}
      {isRecentSalesOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md h-full bg-white shadow-2xl flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-emerald-600" />
                <h3 className="font-extrabold text-base text-slate-900">
                  Recent Counter Receipts
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsRecentSalesOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* In-Drawer Search Bar: Search by Mobile No or Invoice # */}
            <div className="p-3 bg-slate-50 border-b border-slate-200">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={recentSearchQuery}
                  onChange={(e) => setRecentSearchQuery(e.target.value)}
                  placeholder="Search by customer mobile (e.g. 017...) or invoice #..."
                  className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 font-medium transition-all"
                  autoFocus
                />
                {recentSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setRecentSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                    title="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {recentSearchQuery.trim() && (
                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2 px-1">
                  <span>
                    Searching: <strong className="text-slate-900 font-mono">"{recentSearchQuery.trim()}"</strong>
                  </span>
                  <span className="font-bold text-emerald-700">
                    {recentSales.length} invoice{recentSales.length !== 1 ? 's' : ''} found
                  </span>
                </div>
              )}
            </div>

            {/* Sales List */}
            <div className="flex-1 p-4 overflow-y-auto divide-y divide-slate-100 space-y-2">
              {loadingRecent ? (
                <div className="p-8 text-center text-xs text-slate-400 space-y-1">
                  <div className="animate-pulse font-medium">Searching receipts...</div>
                </div>
              ) : recentSales.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  {recentSearchQuery.trim() ? (
                    <div>
                      <p className="font-bold text-slate-600 text-sm mb-1">No invoices found</p>
                      <p>No receipts matched mobile or invoice "{recentSearchQuery.trim()}".</p>
                    </div>
                  ) : (
                    'No receipts found for today'
                  )}
                </div>
              ) : (
                recentSales.map((s) => (
                  <div key={s._id} className="pt-3 pb-2 flex flex-col gap-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="font-mono font-bold text-xs text-slate-900">
                          {s.invoiceNo}
                        </span>
                        <div className="text-[11px] text-slate-400 flex items-center flex-wrap gap-1 mt-0.5">
                          <span>
                            {new Date(s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {s.items.length} items
                          </span>
                          {s.customerPhone && (
                            <span
                              onClick={() => setRecentSearchQuery(s.customerPhone!)}
                              className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200/80 px-2 py-0.5 rounded-md font-mono font-bold text-[10px] cursor-pointer hover:bg-emerald-100 transition-colors"
                              title="Click to filter by this phone number"
                            >
                              <Phone className="w-2.5 h-2.5 text-emerald-600" />
                              <span>{s.customerPhone}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          s.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : s.status === 'partially_returned'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {s.status === 'partially_returned' ? 'PARTIALLY RETURNED' : s.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <div>
                        <span className="font-black text-slate-900 text-sm">
                          ৳{s.total.toFixed(2)}
                        </span>
                        {s.refundedAmount && s.refundedAmount > 0 ? (
                          <div className="text-[10px] text-rose-600 font-semibold">
                            Refunded: ৳{s.refundedAmount.toFixed(2)} • Net: ৳{(s.total - s.refundedAmount).toFixed(2)}
                          </div>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {/* Reprint Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setCompletedSale(s);
                            setIsRecentSalesOpen(false);
                          }}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-[11px] flex items-center gap-1 transition-colors"
                          title="Reprint Customer Receipt"
                        >
                          <Printer className="w-3 h-3" />
                          <span>Reprint</span>
                        </button>

                        {/* Return / Void Button */}
                        {s.status !== 'voided' && (
                          <button
                            type="button"
                            onClick={() => {
                              setReturningSale(s);
                            }}
                            className="px-2.5 py-1 text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 font-bold rounded-lg text-[11px] flex items-center gap-1 transition-colors"
                            title="Return individual products or full void"
                          >
                            <RotateCcw className="w-3 h-3 text-amber-600" />
                            <span>Return / Void</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 text-center">
              <button
                type="button"
                onClick={() => setIsRecentSalesOpen(false)}
                className="w-full py-2 bg-slate-200 hover:bg-slate-300 font-bold text-xs text-slate-700 rounded-xl"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* OWNER VOID SALE CONFIRMATION MODAL                                        */}
      {/* ========================================================================= */}
      {voidingSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  Void Sale — {voidingSale.invoiceNo}
                </h3>
                <p className="text-xs text-slate-400">
                  Amount: ৳{voidingSale.total.toFixed(2)} • Return items to stock
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              <p className="text-xs text-slate-600">
                Voiding this sale will <strong>immediately restore product quantities</strong> back to
                inventory stock and write an immutable audit record in the Stock Movement Ledger.
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Reason for Voiding <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cashier scanning error, customer cancellation"
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVoidingSale(null)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!voidReason.trim() || voidLoading}
                  onClick={handleConfirmVoid}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-sm disabled:opacity-50"
                >
                  {voidLoading ? 'Voiding...' : 'Confirm Void & Restock'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Return & Refund Modal (Partial or Full) */}
      {returningSale && (
        <ReturnRefundModal
          sale={returningSale}
          onClose={() => setReturningSale(null)}
          onSuccess={() => {
            fetchRecentSales();
            fetchData();
          }}
        />
      )}

      {/* Restock Demand Request Modal from POS Counter */}
      <RestockRequestModal
        isOpen={isRestockModalOpen}
        onClose={() => {
          setIsRestockModalOpen(false);
          setRequestingProduct(null);
        }}
        product={requestingProduct}
        products={products}
      />
    </div>
  );
};

export default PosBillingPage;

