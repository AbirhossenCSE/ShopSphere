import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageToggle } from './LanguageToggle';
import { api } from '../services/api';
import { Menu, CheckCircle2, AlertCircle, Activity, Clock, Flame } from 'lucide-react';

interface TopHeaderProps {
  onToggleSidebar: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({ onToggleSidebar }) => {
  const { user } = useAuth();
  const { settings } = useStoreSettings();
  const { t } = useLanguage();
  const location = useLocation();
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [expiryAlertCount, setExpiryAlertCount] = useState<number>(0);
  const [hasUrgentExpiry, setHasUrgentExpiry] = useState<boolean>(false);

  useEffect(() => {
    api.get('/health')
      .then((res) => setHealth(res.data))
      .catch(() => setHealth(null))
      .finally(() => setLoading(false));

    if (user) {
      api.get('/products/expiry/alerts?window=all')
        .then((res) => {
          const total = (res.data.data?.expiredCount || 0) + (res.data.data?.within7DaysCount || 0) + (res.data.data?.within15DaysCount || 0) + (res.data.data?.within30DaysCount || 0);
          setExpiryAlertCount(total);
          setHasUrgentExpiry((res.data.data?.expiredCount || 0) > 0 || (res.data.data?.within7DaysCount || 0) > 0);
        })
        .catch(() => {});
    }
  }, [user, location.pathname]);

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/') return t.topHeader.overview;
    if (path === '/products/new') return t.topHeader.productsNew;
    if (path.startsWith('/products/') && path.endsWith('/edit')) return t.topHeader.productsEdit;
    if (path.startsWith('/products')) return t.topHeader.products;
    if (path.startsWith('/suppliers')) {
      const search = new URLSearchParams(location.search);
      if (search.get('tab') === 'suppliers') return t.topHeader.suppliers;
      return t.topHeader.purchaseOrders;
    }
    if (path === '/staff/audit') return t.topHeader.staffAudit;
    if (path.startsWith('/staff')) return t.topHeader.staff;
    if (path.startsWith('/pos')) return t.topHeader.pos;
    if (path.startsWith('/customers')) return t.topHeader.customers;
    if (path.startsWith('/reports')) return t.topHeader.reports;
    if (path.startsWith('/profile')) return t.topHeader.profile;
    if (path.startsWith('/login')) return t.topHeader.login;
    return `${settings.shopName || 'SuperSwart'} POS`;
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3">
        {/* Mobile Hamburger Menu Toggle */}
        <button
          onClick={onToggleSidebar}
          className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          title="Open Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
          {getPageTitle()}
        </h2>
      </div>

      {/* Right: API Health Indicator & Profile Shortcut */}
      <div className="flex items-center gap-2.5">
        {loading ? (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500 animate-pulse">
            <Activity className="w-3 h-3 mr-1 animate-spin" />
            <span className="hidden sm:inline">Connecting...</span>
          </span>
        ) : health?.database?.isConnected ? (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            <span className="hidden sm:inline">System Live</span>
            <span className="sm:hidden">Online</span>
          </span>
        ) : (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertCircle className="w-3.5 h-3.5 mr-1 text-rose-600" />
            <span className="hidden sm:inline">DB Disconnected</span>
            <span className="sm:hidden">Offline</span>
          </span>
        )}

        {/* Expiry Alerts Quick Bell */}
        {user && (
          <Link
            to="/products?tab=expiry"
            className={`relative p-2 rounded-xl transition-all flex items-center justify-center ${
              hasUrgentExpiry
                ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 animate-pulse'
                : expiryAlertCount > 0
                ? 'bg-amber-50 text-amber-600 hover:bg-amber-100 border border-amber-200'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
            }`}
            title={
              hasUrgentExpiry
                ? t.expiry.urgentWarning
                : `${expiryAlertCount} ${t.expiry.totalExpiring}`
            }
          >
            <Clock className="w-4 h-4" />
            {expiryAlertCount > 0 && (
              <span
                className={`absolute -top-1 -right-1 text-[10px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center text-white shadow-xs ${
                  hasUrgentExpiry ? 'bg-rose-600 ring-2 ring-white' : 'bg-amber-600 ring-2 ring-white'
                }`}
              >
                {expiryAlertCount > 99 ? '99+' : expiryAlertCount}
              </span>
            )}
          </Link>
        )}

        {/* Language Switcher */}
        <LanguageToggle />

        {/* Quick User Profile Pill */}
        {user && (
          <Link
            to="/profile"
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-full text-xs font-semibold text-slate-700 transition-colors"
            title="Manage Profile & Password"
          >
            <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <span className="hidden sm:inline font-bold text-slate-800 truncate max-w-[120px]">
              {user.name}
            </span>
            <span className="text-[10px] font-bold text-slate-500 uppercase px-1.5 py-0.2 bg-white rounded border border-slate-200">
              {user.role}
            </span>
          </Link>
        )}
      </div>
    </header>
  );
};

