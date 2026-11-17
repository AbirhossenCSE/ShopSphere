import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { api } from '../services/api';
import {
  Store,
  Lock,
  Mail,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  UserCheck,
  Zap,
  Receipt,
  Boxes,
  TrendingUp,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

interface DemoAccount {
  role: 'owner' | 'salesman';
  title: string;
  subtitle: string;
  email: string;
  password: string;
  badgeLabel: string;
  theme: {
    avatarBg: string;
    border: string;
    badgeBg: string;
    badgeText: string;
    btnBg: string;
    btnHover: string;
    btnText: string;
    cardHoverBorder: string;
    ring: string;
  };
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: 'owner',
    title: 'SuperSwart Owner',
    subtitle: 'Admin • Full Analytics & Stock Control',
    email: 'owner@superswart.com',
    password: 'owner123456',
    badgeLabel: 'Owner • All Access',
    theme: {
      avatarBg: 'bg-gradient-to-tr from-emerald-600 to-teal-500 text-white shadow-emerald-500/20',
      border: 'border-emerald-200/80',
      badgeBg: 'bg-emerald-50 border border-emerald-200/60',
      badgeText: 'text-emerald-800',
      btnBg: 'bg-emerald-600',
      btnHover: 'hover:bg-emerald-700',
      btnText: 'text-white',
      cardHoverBorder: 'hover:border-emerald-400 hover:shadow-emerald-500/5',
      ring: 'focus:ring-emerald-500',
    },
  },
  {
    role: 'salesman',
    title: 'Rafiqul Islam',
    subtitle: 'Salesman • Day Shift (POS Billing)',
    email: 'salesman1@superswart.com',
    password: 'salesman123456',
    badgeLabel: 'Salesman • Day Shift',
    theme: {
      avatarBg: 'bg-gradient-to-tr from-sky-600 to-blue-500 text-white shadow-blue-500/20',
      border: 'border-sky-200/80',
      badgeBg: 'bg-sky-50 border border-sky-200/60',
      badgeText: 'text-sky-800',
      btnBg: 'bg-sky-600',
      btnHover: 'hover:bg-sky-700',
      btnText: 'text-white',
      cardHoverBorder: 'hover:border-sky-400 hover:shadow-sky-500/5',
      ring: 'focus:ring-sky-500',
    },
  },
  {
    role: 'salesman',
    title: 'Tanvir Hasan',
    subtitle: 'Salesman • Evening Shift (POS Billing)',
    email: 'salesman2@superswart.com',
    password: 'salesman123456',
    badgeLabel: 'Salesman • Evening Shift',
    theme: {
      avatarBg: 'bg-gradient-to-tr from-indigo-600 to-purple-500 text-white shadow-indigo-500/20',
      border: 'border-indigo-200/80',
      badgeBg: 'bg-indigo-50 border border-indigo-200/60',
      badgeText: 'text-indigo-800',
      btnBg: 'bg-indigo-600',
      btnHover: 'hover:bg-indigo-700',
      btnText: 'text-white',
      cardHoverBorder: 'hover:border-indigo-400 hover:shadow-indigo-500/5',
      ring: 'focus:ring-indigo-500',
    },
  },
];

export const LoginPage: React.FC = () => {
  const { login, isAuthenticated, user } = useAuth();
  const { settings } = useStoreSettings();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authenticatingAccount, setAuthenticatingAccount] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);

  // If already authenticated, redirect automatically
  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(user.role === 'owner' ? '/' : '/pos', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    // Check backend health & MongoDB connectivity
    api
      .get('/health')
      .then((res) => {
        setDbConnected(res.data?.database?.isConnected ?? false);
      })
      .catch(() => setDbConnected(false));
  }, []);

  const handleLoginSuccess = (role: string) => {
    if (role === 'owner') {
      navigate('/', { replace: true });
    } else {
      navigate('/pos', { replace: true });
    }
  };

  const executeLogin = async (loginEmail: string, loginPassword: string, accountId?: string) => {
    setError(null);
    setLoading(true);
    if (accountId) setAuthenticatingAccount(accountId);

    try {
      const loggedInUser = await login(loginEmail, loginPassword);
      handleLoginSuccess(loggedInUser.role);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Login failed. Please verify your credentials.';
      setError(msg);
    } finally {
      setLoading(false);
      setAuthenticatingAccount(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeLogin(email, password);
  };

  const handleFillCredentials = (acc: DemoAccount) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setError(null);
  };

  const handleQuickLogin = async (acc: DemoAccount) => {
    setEmail(acc.email);
    setPassword(acc.password);
    await executeLogin(acc.email, acc.password, acc.email);
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-slate-900 font-sans antialiased selection:bg-emerald-500 selection:text-white">
      {/* ========================================================
          LEFT COLUMN: Premium Brand Showcase & Features (Desktop)
          ======================================================== */}
      <div className="lg:w-[46%] xl:w-[42%] bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-950 text-white relative overflow-hidden flex flex-col justify-between p-8 sm:p-12 lg:p-16 border-b lg:border-b-0 lg:border-r border-slate-800">
        {/* Ambient lighting effects */}
        <div className="absolute top-0 -left-1/4 w-96 h-96 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.04] pointer-events-none" />

        {/* Brand Header */}
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-emerald-500/30 overflow-hidden">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt={settings.shopName || 'SuperSwart'} className="w-full h-full object-contain p-1" />
              ) : (
                <Store className="w-7 h-7 text-slate-950" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black tracking-tight text-white">
                  {!settings.shopName || settings.shopName === 'SuperSwart' || settings.shopName === 'ShopSphere' ? (
                    <>
                      Super<span className="text-emerald-400">Swart</span>
                    </>
                  ) : (
                    settings.shopName
                  )}
                </span>
                <span className="text-[10px] uppercase tracking-widest font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  POS
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium">
                {settings.tagline || 'Supershop Management & Retail POS'}
              </p>
            </div>
          </div>
        </div>

        {/* Center Hero Content */}
        <div className="relative z-10 my-10 lg:my-0 space-y-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Smart Physical Retail Operating System</span>
            </div>
            <h1 className="text-3xl sm:text-4xl xl:text-5xl font-extrabold text-white tracking-tight leading-[1.15]">
              High-Speed Billing & <br />
              <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
                Live Inventory Ledger
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed">
              Designed for physical grocery & retail supershops in Bangladesh. Featuring atomic
              concurrency control, live stock ledger, 1-click supplier restock, and owner profit analytics.
            </p>
          </div>

          {/* 3 Core System Feature Cards */}
          <div className="space-y-3 max-w-lg">
            <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] backdrop-blur-sm hover:bg-white/[0.07] transition-all">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 flex-shrink-0 mt-0.5">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Fast POS Billing & Receipts</h4>
                <p className="text-xs text-slate-400 leading-relaxed mt-0.5">
                  Barcode scanner lookup, instant cash change calculator, and 80mm thermal receipt printing.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] backdrop-blur-sm hover:bg-white/[0.07] transition-all">
              <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-400 flex-shrink-0 mt-0.5">
                <Boxes className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Real-Time Stock Ledger</h4>
                <p className="text-xs text-slate-400 leading-relaxed mt-0.5">
                  Every item sale, stock receipt, and manual recount is immutably logged in the stock ledger.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] backdrop-blur-sm hover:bg-white/[0.07] transition-all">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 flex-shrink-0 mt-0.5">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Owner Profit & Loss Analytics</h4>
                <p className="text-xs text-slate-400 leading-relaxed mt-0.5">
                  Real-time profit tracking with purchase cost snapshotting. Wholesale margins kept confidential from salesmen.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info & live badge */}
        <div className="relative z-10 pt-6 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="font-medium text-slate-300">
              {dbConnected === false ? 'MongoDB Connecting...' : 'MongoDB Atlas Live & Operational'}
            </span>
          </div>
          <div className="text-slate-400 font-mono text-[11px]">
            {(!settings.shopName || settings.shopName === 'ShopSphere' ? 'SuperSwart' : settings.shopName).toLowerCase()} v1.0 • Enterprise POS
          </div>
        </div>
      </div>

      {/* ========================================================
          RIGHT COLUMN: Modern Authentication & 1-Click Shortcuts
          ======================================================== */}
      <div className="lg:w-[54%] xl:w-[58%] bg-slate-50 flex flex-col justify-center items-center p-6 sm:p-10 lg:p-14 overflow-y-auto min-h-screen">
        <div className="w-full max-w-lg space-y-6">
          {/* Form Header */}
          <div className="text-left space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Staff & Owner Portal</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Sign In to Terminal
            </h2>
            <p className="text-sm text-slate-600">
              Select a 1-click test role below or sign in manually with your account.
            </p>
          </div>

          {/* Database Disconnection Warning */}
          {dbConnected === false && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs shadow-xs">
              <div className="flex items-center gap-2 font-bold mb-1">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>MongoDB is Currently Disconnected</span>
              </div>
              <p className="text-amber-700">
                Please verify your MongoDB Atlas URI inside{' '}
                <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">server/.env</code>.
              </p>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-800 text-sm shadow-xs animate-shake">
              <ShieldAlert className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-600" />
              <div className="flex-1 font-medium">{error}</div>
            </div>
          )}

          {/* ========================================================
              QUICK TEST CREDENTIALS: 3 User 1-Click Shortcuts
              ======================================================== */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Zap className="w-3.5 h-3.5 fill-current" />
                </div>
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  1-Click Test Sign-In
                </span>
              </div>
              <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                ⚡ Instant Access
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {DEMO_ACCOUNTS.map((acc) => {
                const isSelected = email === acc.email;
                const isCurrentAuthenticating = authenticatingAccount === acc.email;
                const isOwner = acc.role === 'owner';

                return (
                  <div
                    key={acc.email}
                    className={`group relative rounded-2xl border p-3 transition-all flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-slate-50 border-emerald-400 ring-2 ring-emerald-500/20 shadow-sm'
                        : `bg-white border-slate-200 ${acc.theme.cardHoverBorder} hover:shadow-sm`
                    }`}
                  >
                    {/* Left Info Area (Click to Autofill) */}
                    <button
                      type="button"
                      onClick={() => handleFillCredentials(acc)}
                      className="flex-1 text-left flex items-center gap-3 min-w-0"
                      title={`Click to fill credentials for ${acc.title}`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm ${acc.theme.avatarBg} transition-transform group-hover:scale-105`}
                      >
                        {isOwner ? (
                          <ShieldCheck className="w-5 h-5" />
                        ) : (
                          <UserCheck className="w-5 h-5" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-slate-900 truncate">
                            {acc.title}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${acc.theme.badgeBg} ${acc.theme.badgeText}`}
                          >
                            {acc.badgeLabel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-mono truncate mt-0.5">
                          {acc.email}
                        </p>
                      </div>
                    </button>

                    {/* Right 1-Click Action Button */}
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleQuickLogin(acc)}
                      className={`flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl transition-all flex-shrink-0 shadow-xs ${acc.theme.btnBg} ${acc.theme.btnHover} ${acc.theme.btnText} disabled:opacity-50`}
                      title={`Sign in immediately as ${acc.title}`}
                    >
                      {isCurrentAuthenticating ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Entering...</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-3.5 h-3.5 fill-current" />
                          <span>Sign In</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-slate-50 px-3 font-bold text-slate-400 tracking-wider">
                Or Sign In With Credentials
              </span>
            </div>
          </div>

          {/* ========================================================
              MANUAL CREDENTIALS FORM
              ======================================================== */}
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Email or Mobile Number
              </label>
              <div className="relative rounded-xl shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. owner@superswart.com or 01700000000"
                  className="block w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm placeholder:text-slate-400 text-slate-800 transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Password
                </label>
                <span className="text-[11px] text-slate-400">Default: password123456</span>
              </div>
              <div className="relative rounded-xl shadow-xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your security password"
                  className="block w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm placeholder:text-slate-400 text-slate-800 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold py-3 px-4 rounded-xl shadow-md shadow-emerald-600/25 transition-all disabled:opacity-50 text-sm hover:shadow-lg active:scale-[0.99]"
            >
              {loading && !authenticatingAccount ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Terminal</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Privacy & System Security Note */}
          <div className="text-center text-xs text-slate-500 flex items-center justify-center gap-1.5 pt-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Protected Physical Supershop POS System • SSL Encrypted</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
