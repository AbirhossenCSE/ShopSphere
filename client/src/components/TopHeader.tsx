import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../services/api';
import { Menu, CheckCircle2, AlertCircle, Activity } from 'lucide-react';

interface TopHeaderProps {
  onToggleSidebar: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({ onToggleSidebar }) => {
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
    if (path.startsWith('/products')) return 'Products & Inventory';
    if (path.startsWith('/suppliers')) {
      const search = new URLSearchParams(location.search);
      if (search.get('tab') === 'suppliers') return 'Suppliers Directory';
      return 'Purchase Orders & Restock';
    }
    if (path.startsWith('/staff')) return 'Staff & Salesmen Management';
    if (path.startsWith('/pos')) return 'POS Billing Counter';
    if (path.startsWith('/login')) return 'Sign In';
    return 'ShopSphere POS';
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

      {/* Right: API Health Indicator */}
      <div className="flex items-center gap-2">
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
      </div>
    </header>
  );
};

