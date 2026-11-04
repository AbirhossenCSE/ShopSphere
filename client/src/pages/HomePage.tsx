import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { 
  Store, 
  ShoppingCart, 
  Boxes, 
  Truck, 
  TrendingUp, 
  CheckCircle2, 
  AlertCircle, 
  Activity,
  ArrowRight
} from 'lucide-react';

interface HealthData {
  status: string;
  message: string;
  uptime: number;
  environment: string;
  database: {
    isConnected: boolean;
    state: string;
  };
}

export const HomePage: React.FC = () => {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkServerHealth = async () => {
      try {
        setLoading(true);
        const res = await api.get<HealthData>('/health');
        setHealth(res.data);
        setError(null);
      } catch (err: any) {
        setError(err.message || 'Cannot reach server');
      } finally {
        setLoading(false);
      }
    };

    checkServerHealth();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight text-slate-900">ShopSphere</span>
              <span className="text-xs font-semibold uppercase ml-2 px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full">Supershop POS</span>
            </div>
          </div>

          {/* Server Connection Status Pill */}
          <div className="flex items-center gap-2">
            {loading ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 animate-pulse">
                <Activity className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Connecting API...
              </span>
            ) : health ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
                API Connected ({health.database.isConnected ? 'DB Active' : 'DB Ready'})
              </span>
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
                <AlertCircle className="w-3.5 h-3.5 mr-1.5 text-rose-600" />
                API Offline: {error}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Hero / Main Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight sm:text-5xl">
            Retail Supershop Management & POS System
          </h1>
          <p className="mt-4 text-lg text-slate-600">
            A high-speed, reliable Point-of-Sale and inventory ledger tailored for supershops, grocery stores, and retail supermarkets.
          </p>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1: POS Billing */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
              <ShoppingCart className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">POS Billing Counter</h3>
            <p className="text-sm text-slate-600 mb-4">
              Fast product search, decimal weights (kg/litres), atomic concurrency check & printable receipts.
            </p>
            <div className="text-xs font-semibold text-blue-600 flex items-center gap-1">
              Salesman & Owner <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Card 2: Inventory & Stock */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
              <Boxes className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Stock & Ledger</h3>
            <p className="text-sm text-slate-600 mb-4">
              Live stock counts, low-stock alerts, damaged item adjustments, and immutable movement ledger.
            </p>
            <div className="text-xs font-semibold text-amber-600 flex items-center gap-1">
              Full Stock Control <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Card 3: Suppliers & Restock */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
              <Truck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Suppliers & POs</h3>
            <p className="text-sm text-slate-600 mb-4">
              1-click purchase orders from low-stock lists, supplier records, and seamless goods receiving.
            </p>
            <div className="text-xs font-semibold text-purple-600 flex items-center gap-1">
              Automated Restock <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Card 4: Profit Reports */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <TrendingUp className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Profit & Analytics</h3>
            <p className="text-sm text-slate-600 mb-4">
              Real profit tracking using historical cost snapshots, best-selling items, and staff performance.
            </p>
            <div className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
              Owner Dashboard <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* System Status Card */}
        {health && (
          <div className="mt-10 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-4">
              System Environment & Runtime Diagnostics
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-500 block text-xs">API Status</span>
                <span className="font-semibold text-emerald-600 uppercase">{health.status}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-500 block text-xs">Uptime</span>
                <span className="font-semibold text-slate-800">{health.uptime}s</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-500 block text-xs">Environment</span>
                <span className="font-semibold text-slate-800 capitalize">{health.environment}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-500 block text-xs">Database State</span>
                <span className="font-semibold text-slate-800 capitalize">{health.database.state}</span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        ShopSphere Supershop Management System © 2026. All rights reserved.
      </footer>
    </div>
  );
};

