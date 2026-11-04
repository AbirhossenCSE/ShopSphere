import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { StaffManagementPage } from './pages/StaffManagementPage';
import { ProductsPage } from './pages/ProductsPage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-slate-50 flex flex-col">
          <Navbar />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              
              {/* Products & Inventory (Protected for all authenticated staff) */}
              <Route
                path="/products"
                element={
                  <ProtectedRoute>
                    <ProductsPage />
                  </ProtectedRoute>
                }
              />

              {/* Owner Protected Routes */}
              <Route
                path="/staff"
                element={
                  <ProtectedRoute requiredRole="owner">
                    <StaffManagementPage />
                  </ProtectedRoute>
                }
              />

              {/* POS Billing Counter Placeholder */}
              <Route
                path="/pos"
                element={
                  <ProtectedRoute>
                    <div className="max-w-4xl mx-auto py-16 px-4 text-center">
                      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                        <h2 className="text-2xl font-bold text-slate-800 mb-2">POS Billing Counter</h2>
                        <p className="text-slate-500 mb-6 text-sm">
                          POS billing counter will be unlocked in Phase 5.
                        </p>
                        <a
                          href="/products"
                          className="inline-block bg-emerald-600 text-white font-bold px-5 py-2.5 rounded-xl text-sm"
                        >
                          View Products & Inventory
                        </a>
                      </div>
                    </div>
                  </ProtectedRoute>
                }
              />

              {/* Catch-all redirect */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
