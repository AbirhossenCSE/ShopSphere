import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import { CategoryDto } from '@shopsphere/shared';
import { 
  Store, 
  LayoutDashboard, 
  Boxes, 
  ShoppingCart, 
  Users, 
  ChevronDown, 
  ChevronRight, 
  AlertTriangle, 
  History, 
  Package, 
  Tag, 
  LogOut, 
  ShieldCheck, 
  UserCheck, 
  FolderPlus,
  Truck,
  Building2,
  UserCircle,
  ClipboardList,
  ShoppingBag,
  PlusCircle,
  BarChart3,
  TrendingUp,
  RotateCcw,
  HeartHandshake,
  Clock,
  Flame,
  X
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCategoryModal?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  isOpen, 
  onClose,
  onOpenCategoryModal 
}) => {
  const { user, isAuthenticated, isOwner, logout } = useAuth();
  const { settings } = useStoreSettings();
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Accordion state for Products & Inventory sub-menu (initially collapsed)
  const isProductsActive = location.pathname.startsWith('/products');
  const [isProductsMenuOpen, setIsProductsMenuOpen] = useState<boolean>(false);
  const [isCategoriesMenuOpen, setIsCategoriesMenuOpen] = useState<boolean>(false);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [lowStockCount, setLowStockCount] = useState<number>(0);
  const [pendingRestockCount, setPendingRestockCount] = useState<number>(0);
  const [expiryCount, setExpiryCount] = useState<number>(0);

  // Accordion state for Suppliers & Restock sub-menu (initially collapsed)
  const isSuppliersActive = location.pathname.startsWith('/suppliers');
  const [isSuppliersMenuOpen, setIsSuppliersMenuOpen] = useState<boolean>(false);
  const [supplierCount, setSupplierCount] = useState<number>(0);
  const [pendingPoCount, setPendingPoCount] = useState<number>(0);

  // Accordion state for Reports & Analytics sub-menu (initially collapsed)
  const isReportsActive = location.pathname.startsWith('/reports');
  const [isReportsMenuOpen, setIsReportsMenuOpen] = useState<boolean>(false);

  // Accordion state for Staff Management sub-menu
  const isStaffActive = location.pathname.startsWith('/staff');
  const [isStaffMenuOpen, setIsStaffMenuOpen] = useState<boolean>(isStaffActive);

  const currentTab = searchParams.get('tab') || 'catalog';
  const currentCategory = searchParams.get('category') || '';
  const currentPoTab = searchParams.get('tab') || 'orders';
  const currentReportTab = searchParams.get('tab') || 'profits';
  const currentStaffTab = searchParams.get('tab') || 'accounts';

  useEffect(() => {
    if (isStaffActive) {
      setIsStaffMenuOpen(true);
    }
  }, [isStaffActive]);

  // Load categories, low stock, suppliers and PO counts for sub-menus
  useEffect(() => {
    if (!isAuthenticated) return;

    api.get<{ success: boolean; data: CategoryDto[] }>('/categories')
      .then((res) => setCategories(res.data.data))
      .catch((err) => console.error('Failed to load categories in sidebar', err));

    api.get('/restock-requests', { params: { status: 'pending', limit: 1 } })
      .then((res) => {
        setPendingRestockCount(res.data?.summary?.pending || 0);
      })
      .catch(() => {});

    api.get('/products/expiry/alerts?window=all')
      .then((res) => {
        const total = (res.data.data?.expiredCount || 0) + (res.data.data?.within7DaysCount || 0) + (res.data.data?.within15DaysCount || 0) + (res.data.data?.within30DaysCount || 0);
        setExpiryCount(total);
      })
      .catch(() => {});

    if (isOwner) {
      api.get('/inventory/low-stock')
        .then((res) => {
          setLowStockCount(res.data.data?.totalAlerts || 0);
        })
        .catch(() => {});

      api.get('/suppliers')
        .then((res) => {
          setSupplierCount(res.data.data?.length || 0);
        })
        .catch(() => {});

      api.get('/purchase-orders', { params: { status: 'ordered', limit: 1 } })
        .then((res) => {
          setPendingPoCount(res.data.data?.pagination?.total || 0);
        })
        .catch(() => {});
    }
  }, [isAuthenticated, isOwner, location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
    onClose();
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          onClick={onClose} 
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm md:hidden transition-opacity" 
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-300 ease-in-out md:translate-x-0 ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Top: Brand Header */}
        <div>
          <div className="h-16 px-6 border-b border-slate-100 flex items-center justify-between">
            <Link to="/" onClick={onClose} className="flex items-center space-x-3 overflow-hidden">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden shrink-0 ${
                  settings.logoUrl
                    ? 'bg-transparent border border-slate-200/80 shadow-2xs'
                    : 'text-white shadow-md shadow-emerald-600/20'
                }`}
                style={settings.logoUrl ? undefined : { backgroundColor: settings.themeColor || '#10b981' }}
              >
                {settings.logoUrl ? (
                  <img
                    src={settings.logoUrl}
                    alt={settings.shopName}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      // Fallback if image fails to load
                      (e.currentTarget as HTMLElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <Store className="w-6 h-6" />
                )}
              </div>
              <div className="min-w-0">
                <span className="text-lg font-extrabold tracking-tight text-slate-900 truncate block">
                  {settings.shopName || 'ShopSphere'}
                </span>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full inline-block truncate max-w-[140px]">
                  {settings.tagline || 'POS'}
                </span>
              </div>
            </Link>

            <button 
              onClick={onClose}
              className="md:hidden text-slate-400 hover:text-slate-600 p-1.5 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Menu */}
          <nav className="p-4 space-y-1.5 overflow-y-auto max-h-[calc(100vh-10rem)]">
            {/* 1. Overview */}
            <Link
              to="/"
              onClick={onClose}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                isActive('/')
                  ? 'bg-emerald-50 text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 text-slate-400" />
              <span>{t.nav.overview}</span>
            </Link>

            {/* 2. Products & Inventory (COLLAPSIBLE MAIN MENU) */}
            {isAuthenticated && (
              <div className="space-y-1">
                {/* Main Menu Button */}
                <button
                  type="button"
                  onClick={() => setIsProductsMenuOpen(!isProductsMenuOpen)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isProductsActive
                      ? 'bg-slate-100 text-slate-900 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Boxes className="w-4 h-4 text-emerald-600" />
                    <span>{t.nav.productsInventory}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {lowStockCount > 0 && isOwner && (
                      <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                        {lowStockCount}
                      </span>
                    )}
                    {isProductsMenuOpen ? (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {/* Sub-menu Items (Expands when clicked) */}
                {isProductsMenuOpen && (
                  <div className="pl-6 pr-2 py-1 space-y-1 border-l-2 border-slate-100 ml-4 animate-in fade-in slide-in-from-top-1 duration-150">
                    {/* Sub 1: All Products Catalog */}
                    <Link
                      to="/products?tab=catalog"
                      onClick={onClose}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        location.pathname === '/products' && currentTab === 'catalog' && !currentCategory
                          ? 'bg-emerald-50 text-emerald-700 font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <Package className="w-3.5 h-3.5" />
                      <span>{t.nav.allProducts}</span>
                    </Link>

                    {/* Sub 2: Add New Product (Owner only) */}
                    {isOwner && (
                      <Link
                        to="/products/new"
                        onClick={onClose}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          location.pathname === '/products/new'
                            ? 'bg-emerald-50 text-emerald-700 font-bold'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                      >
                        <PlusCircle className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{t.nav.addNewProduct}</span>
                      </Link>
                    )}

                    {/* Sub 2: Restock Requests (Both Owner & Salesman) */}
                    <Link
                      to="/products?tab=requests"
                      onClick={onClose}
                      className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        isProductsActive && currentTab === 'requests'
                          ? 'bg-emerald-50 text-emerald-700 font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <ClipboardList className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{t.nav.restockRequests}</span>
                      </div>
                      {pendingRestockCount > 0 && (
                        <span className="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full">
                          {pendingRestockCount}
                        </span>
                      )}
                    </Link>

                    {/* Sub 2: Low Stock Alerts (Owner only) */}
                    {isOwner && (
                      <Link
                        to="/products?tab=low-stock"
                        onClick={onClose}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          isProductsActive && currentTab === 'low-stock'
                            ? 'bg-amber-50 text-amber-800 font-bold'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                          <span>{t.nav.lowStockAlerts}</span>
                        </div>
                        {lowStockCount > 0 && (
                          <span className="bg-amber-200 text-amber-900 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full">
                            {lowStockCount}
                          </span>
                        )}
                      </Link>
                    )}

                    {/* Sub 3: Expiry & Clearance Alerts */}
                    <Link
                      to="/products?tab=expiry"
                      onClick={onClose}
                      className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        isProductsActive && currentTab === 'expiry'
                          ? 'bg-rose-50 text-rose-800 font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Clock className="w-3.5 h-3.5 text-rose-500" />
                        <span>{t.nav.expiryClearance}</span>
                      </div>
                      {expiryCount > 0 && (
                        <span className="bg-rose-100 text-rose-800 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full">
                          {expiryCount}
                        </span>
                      )}
                    </Link>

                    {/* Sub 3: Stock Ledger (Audit) (Owner only) */}
                    {isOwner && (
                      <Link
                        to="/products?tab=movements"
                        onClick={onClose}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          isProductsActive && currentTab === 'movements'
                            ? 'bg-blue-50 text-blue-700 font-bold'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                      >
                        <History className="w-3.5 h-3.5 text-blue-500" />
                        <span>{t.nav.priceHistory}</span>
                      </Link>
                    )}

                    {/* Sub 4: Categories Sub-Section (Collapsible, Initially Collapsed) */}
                    <div className="pt-2 mt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setIsCategoriesMenuOpen(!isCategoriesMenuOpen)}
                        className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-700 hover:bg-slate-50 transition-colors group"
                      >
                        <div className="flex items-center gap-1.5">
                          <span>{t.nav.categories}</span>
                          {categories.length > 0 && (
                            <span className="text-[9px] font-bold bg-slate-100 text-slate-500 px-1.5 py-0.2 rounded-full">
                              {categories.length}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {isOwner && onOpenCategoryModal && (
                            <span
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenCategoryModal();
                              }}
                              className="text-emerald-600 hover:text-emerald-700 p-0.5"
                              title="Add New Category"
                            >
                              <FolderPlus className="w-3 h-3" />
                            </span>
                          )}
                          {isCategoriesMenuOpen ? (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600" />
                          )}
                        </div>
                      </button>

                      {/* Expandable Category List */}
                      {isCategoriesMenuOpen && (
                        <div className="space-y-0.5 mt-1 animate-in fade-in slide-in-from-top-1 duration-150">
                          {categories.map((cat) => (
                            <Link
                              key={cat._id}
                              to={`/products?tab=catalog&category=${cat._id}`}
                              onClick={onClose}
                              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-colors ${
                                isProductsActive && currentCategory === cat._id
                                  ? 'bg-slate-100 text-emerald-800 font-bold'
                                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                              }`}
                            >
                              <Tag className="w-3 h-3 text-slate-400 flex-shrink-0" />
                              <span className="truncate">{cat.name}</span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3. Suppliers & Restock (COLLAPSIBLE MAIN MENU - Owner only) */}
            {isOwner && (
              <div className="space-y-1">
                {/* Main Menu Button */}
                <button
                  type="button"
                  onClick={() => setIsSuppliersMenuOpen(!isSuppliersMenuOpen)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isSuppliersActive
                      ? 'bg-slate-100 text-slate-900 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Truck className="w-4 h-4 text-emerald-600" />
                    <span>{t.nav.suppliersRestock}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {pendingPoCount > 0 && (
                      <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                        {pendingPoCount}
                      </span>
                    )}
                    {isSuppliersMenuOpen ? (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {/* Sub-menu Items (Expands when clicked) */}
                {isSuppliersMenuOpen && (
                  <div className="pl-6 pr-2 py-1 space-y-1 border-l-2 border-slate-100 ml-4 animate-in fade-in slide-in-from-top-1 duration-150">
                    {/* Sub 1: Purchase Orders */}
                    <Link
                      to="/suppliers?tab=orders"
                      onClick={onClose}
                      className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        isSuppliersActive && currentPoTab === 'orders'
                          ? 'bg-emerald-50 text-emerald-700 font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Boxes className="w-3.5 h-3.5" />
                        <span>{t.nav.purchaseOrders}</span>
                      </div>
                      {pendingPoCount > 0 && (
                        <span className="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full">
                          {pendingPoCount}
                        </span>
                      )}
                    </Link>

                    {/* Sub 2: Suppliers Directory */}
                    <Link
                      to="/suppliers?tab=suppliers"
                      onClick={onClose}
                      className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        isSuppliersActive && currentPoTab === 'suppliers'
                          ? 'bg-emerald-50 text-emerald-700 font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Building2 className="w-3.5 h-3.5" />
                        <span>{t.nav.suppliersDirectory}</span>
                      </div>
                      {supplierCount > 0 && (
                        <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                          {supplierCount}
                        </span>
                      )}
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Reports & Analytics (COLLAPSIBLE MAIN MENU - Owner only) */}
            {isOwner && (
              <div className="space-y-1">
                {/* Main Menu Button */}
                <button
                  type="button"
                  onClick={() => setIsReportsMenuOpen(!isReportsMenuOpen)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isReportsActive
                      ? 'bg-slate-100 text-slate-900 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <BarChart3 className="w-4 h-4 text-emerald-600" />
                    <span>{t.nav.reportsAnalytics}</span>
                  </div>
                  <div>
                    {isReportsMenuOpen ? (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {/* Sub-menu Items (Expands when clicked) */}
                {isReportsMenuOpen && (
                  <div className="pl-6 pr-2 py-1 space-y-1 border-l-2 border-slate-100 ml-4 animate-in fade-in slide-in-from-top-1 duration-150">
                    {/* Sub 1: Sales & Product Profits */}
                    <Link
                      to="/reports?tab=profits"
                      onClick={onClose}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        isReportsActive && currentReportTab === 'profits'
                          ? 'bg-emerald-50 text-emerald-700 font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t.nav.salesProfits}</span>
                    </Link>

                    {/* Sub 2: Stock In & Purchases */}
                    <Link
                      to="/reports?tab=purchases"
                      onClick={onClose}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        isReportsActive && currentReportTab === 'purchases'
                          ? 'bg-emerald-50 text-emerald-700 font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <Truck className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{t.nav.stockPurchases}</span>
                    </Link>

                    {/* Sub 3: Damages & Losses */}
                    <Link
                      to="/reports?tab=damages"
                      onClick={onClose}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        isReportsActive && currentReportTab === 'damages'
                          ? 'bg-rose-50 text-rose-800 font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                      <span>{t.nav.damagesLosses}</span>
                    </Link>

                    {/* Sub 4: Returns & Expiry */}
                    <Link
                      to="/reports?tab=returns"
                      onClick={onClose}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        isReportsActive && currentReportTab === 'returns'
                          ? 'bg-emerald-50 text-emerald-700 font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-500" />
                      <span>{t.nav.returnsExpiry}</span>
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* 4. POS Billing */}
            {isAuthenticated && (
              <Link
                to="/pos"
                onClick={onClose}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  isActive('/pos')
                    ? 'bg-emerald-50 text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <ShoppingCart className="w-4 h-4 text-slate-400" />
                <span>{t.nav.posBilling}</span>
              </Link>
            )}

            {/* Customers & Loyalty Points */}
            {isAuthenticated && (
              <Link
                to="/customers"
                onClick={onClose}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  isActive('/customers')
                    ? 'bg-purple-50 text-purple-700 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <HeartHandshake className="w-4 h-4 text-purple-600" />
                <span>{t.nav.customers}</span>
              </Link>
            )}

            {/* 5. Staff Management (COLLAPSIBLE MAIN MENU - Owner only) */}
            {isOwner && (
              <div className="space-y-1">
                {/* Main Menu Button */}
                <button
                  type="button"
                  onClick={() => setIsStaffMenuOpen(!isStaffMenuOpen)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isStaffActive
                      ? 'bg-slate-100 text-slate-900 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Users className="w-4 h-4 text-emerald-600" />
                    <span>{t.nav.staffManagement}</span>
                  </div>
                  <div>
                    {isStaffMenuOpen ? (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {/* Sub-menu Items (Expands when clicked) */}
                {isStaffMenuOpen && (
                  <div className="pl-6 pr-2 py-1 space-y-1 border-l-2 border-slate-100 ml-4 animate-in fade-in slide-in-from-top-1 duration-150">
                    {/* Sub 1: Account Manage */}
                    <Link
                      to="/staff?tab=accounts"
                      onClick={onClose}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        location.pathname === '/staff' && currentStaffTab === 'accounts'
                          ? 'bg-emerald-50 text-emerald-700 font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5 text-slate-500" />
                      <span>{t.nav.accountManage}</span>
                    </Link>

                    {/* Sub 2: Performance */}
                    <Link
                      to="/staff?tab=performance"
                      onClick={onClose}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        location.pathname === '/staff' && currentStaffTab === 'performance'
                          ? 'bg-emerald-50 text-emerald-700 font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t.nav.performance}</span>
                    </Link>

                    {/* Sub 3: Sales & Return Audit */}
                    <Link
                      to="/staff/audit"
                      onClick={onClose}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        location.pathname === '/staff/audit'
                          ? 'bg-emerald-50 text-emerald-700 font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                      <span>{t.nav.salesReturnAudit}</span>
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* 5. User Profile & Account Settings */}
            {isAuthenticated && (
              <Link
                to="/profile"
                onClick={onClose}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  isActive('/profile')
                    ? 'bg-emerald-50 text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <UserCircle className="w-4 h-4 text-slate-400" />
                <span>{t.nav.profile}</span>
              </Link>
            )}
          </nav>
        </div>

        {/* Bottom: User Card & Logout */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          {isAuthenticated && user ? (
            <div className="space-y-3">
              <Link
                to="/profile"
                onClick={onClose}
                className="flex items-center space-x-2.5 min-w-0 p-1.5 -m-1.5 rounded-xl hover:bg-white hover:shadow-sm border border-transparent hover:border-slate-200/80 transition-all group cursor-pointer"
                title="View & Edit Profile"
              >
                <div className="w-8 h-8 rounded-full bg-slate-200 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center text-slate-700 font-bold text-xs flex-shrink-0 transition-colors">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-900 truncate flex items-center gap-1 group-hover:text-emerald-700 transition-colors">
                    {isOwner ? (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    ) : (
                      <UserCheck className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                    )}
                    <span className="truncate">{user.name}</span>
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium capitalize truncate">
                    {user.role} ({user.phone || user.email})
                  </p>
                </div>
              </Link>

              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.nav.signOut}</span>
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              onClick={onClose}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-xl text-xs shadow-sm transition-all"
            >
              <span>{t.topHeader.login}</span>
            </Link>
          )}
        </div>
      </aside>
    </>
  );
};

