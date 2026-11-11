import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { api } from '../services/api';
import { Menu, CheckCircle2, AlertCircle, Activity } from 'lucide-react';

interface TopHeaderProps {
  onToggleSidebar: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({ onToggleSidebar }) => {
  const { user } = useAuth();
  const { settings } = useStoreSettings();
  const location = useLocation();
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/health')
      .then((res) => setHealth(res.data))
      .catch(() => setHealth(null))
      .finally(() => setLoading(false));
  }, []);

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/') return 'Store Overview';
    if (path === '/products/new') return 'Add Master Product';
    if (path.startsWith('/products/') && path.endsWith('/edit')) return 'Edit Product Details';
    if (path.startsWith('/products')) return 'Products & Inventory';
    if (path.startsWith('/suppliers')) {
      const search = new URLSearchParams(location.search);
      if (search.get('tab') === 'suppliers') return 'Suppliers Directory';
      return 'Purchase Orders & Restock';
    }
    if (path.startsWith('/staff')) return 'Staff & Salesmen Management';
    if (path.startsWith('/pos')) return 'POS Billing Counter';
    if (path.startsWith('/profile')) return 'User Profile & Security';
    if (path.startsWith('/login')) return 'Sign In';
    return `${settings.shopName || 'ShopSphere'} POS`;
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

