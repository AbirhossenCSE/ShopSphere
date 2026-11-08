import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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
} from 'lucide-react';

const DEMO_ACCOUNTS = [
  {
    role: 'owner',
    title: 'SuperShop Owner (Admin)',
    subtitle: 'Full Analytics & Store Control',
    email: 'owner@shopsphere.com',
    password: 'owner123456',
  },
  {
    role: 'salesman',
    title: 'Salesman 1 (Day Shift)',
    subtitle: 'Rafiqul Islam • POS Counter',
    email: 'salesman1@shopsphere.com',
    password: 'salesman123456',
  },
  {
    role: 'salesman',
    title: 'Salesman 2 (Evening Shift)',
    subtitle: 'Tanvir Hasan • POS Counter',
    email: 'salesman2@shopsphere.com',
    password: 'salesman123456',
  },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);

  useEffect(() => {
    // Quick check if database is connected
    api
      .get('/health')
      .then((res) => {
        setDbConnected(res.data?.database?.isConnected ?? false);
      })
      .catch(() => setDbConnected(false));
  }, []);

  const handleLoginSuccess = (role: string) => {
    if (role === 'owner') {
      navigate('/');
    } else {
      navigate('/pos');
    }
  };

  const executeLogin = async (loginEmail: string, loginPassword: string) => {
    setError(null);
    setLoading(true);

    try {
      const loggedInUser = await login(loginEmail, loginPassword);
      handleLoginSuccess(loggedInUser.role);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Login failed. Please check your credentials.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeLogin(email, password);
  };

  const handleFillCredentials = (accEmail: string, accPassword: string) => {
    setEmail(accEmail);
    setPassword(accPassword);
    setError(null);
  };

  const handleQuickLogin = async (accEmail: string, accPassword: string) => {
    setEmail(accEmail);
    setPassword(accPassword);
    await executeLogin(accEmail, accPassword);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center text-white mx-auto shadow-md shadow-emerald-500/20 mb-3">
          <Store className="w-7 h-7" />
        </div>
        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Sign In to ShopSphere
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Supershop Point of Sale & Inventory Management
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-3xl sm:px-10">
          {dbConnected === false && (
            <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              <div className="flex items-center gap-2 font-bold mb-1">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>MongoDB is Disconnected</span>
              </div>
              <p className="text-amber-700">
                The backend is running, but no MongoDB database is connected yet. Please check your{' '}
                <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">MONGODB_URI</code> in{' '}
                <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">server/.env</code>.
              </p>
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-700 text-sm">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Email or Phone
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. owner@shopsphere.com or phone"
                  className="block w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm placeholder:text-slate-400 text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="block w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm placeholder:text-slate-400 text-slate-800"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50 text-sm"
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Shortcuts (All 3 Users) */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between mb-3 px-0.5">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Quick Test Credentials
              </span>
              <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                <Zap className="w-3 h-3 fill-current" />
                1-Click Login
              </span>
            </div>

            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((acc) => {
                const isSelected = email === acc.email;
                const isOwner = acc.role === 'owner';

                return (
                  <div
                    key={acc.email}
                    className={`flex items-center justify-between p-2.5 rounded-2xl border transition-all ${
                      isSelected
                        ? 'bg-emerald-50/70 border-emerald-300 shadow-xs'
                        : 'bg-slate-50/80 hover:bg-slate-100/90 border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleFillCredentials(acc.email, acc.password)}
                      className="flex-1 text-left flex items-center gap-2.5 min-w-0 pr-2 group"
                      title={`Click to fill credentials: ${acc.title}`}
                    >
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105 ${
                          isOwner
                            ? 'bg-emerald-600 text-white shadow-xs shadow-emerald-500/20'
                            : 'bg-indigo-600 text-white shadow-xs shadow-indigo-500/20'
                        }`}
                      >
                        {isOwner ? (
                          <ShieldCheck className="w-4 h-4" />
                        ) : (
                          <UserCheck className="w-4 h-4" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-slate-800 truncate">
                            {acc.title}
                          </span>
                          <span
                            className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wider ${
                              isOwner
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-indigo-100 text-indigo-800'
                            }`}
                          >
                            {acc.role}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono truncate">
                          {acc.email}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleQuickLogin(acc.email, acc.password)}
                      className={`flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-xl border shadow-xs transition-all flex-shrink-0 disabled:opacity-50 ${
                        isOwner
                          ? 'bg-white hover:bg-emerald-600 text-emerald-700 hover:text-white border-emerald-200 hover:border-emerald-600'
                          : 'bg-white hover:bg-indigo-600 text-indigo-700 hover:text-white border-indigo-200 hover:border-indigo-600'
                      }`}
                      title={`Sign in immediately as ${acc.title}`}
                    >
                      <Zap className="w-3.5 h-3.5 fill-current" />
                      <span>Sign In</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
