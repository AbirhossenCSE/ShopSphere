import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { StaffManagementPage } from './pages/StaffManagementPage';
import { ProductsPage } from './pages/ProductsPage';
import { SuppliersPage } from './pages/SuppliersPage';

export const App: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-slate-50 flex">
          {/* Left Sidebar (with collapsible Products & Category Sub-menus) */}
          <Sidebar
            isOpen={isSidebarOpen}
            onClose={() => setIsSidebarOpen(false)}
          />

          {/* Right Main Content Panel */}
          <div className="flex-1 flex flex-col min-w-0 md:pl-72">
            <TopHeader onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} />
            
            <main className="flex-1 overflow-y-auto">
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

                {/* Staff Management (Owner only) */}
                <Route
                  path="/staff"
                  element={
                    <ProtectedRoute requiredRole="owner">
                      <StaffManagementPage />
                    </ProtectedRoute>
                  }
                />

                {/* Suppliers & Restock Orders (Owner only) */}
                <Route
                  path="/suppliers"
                  element={
                    <ProtectedRoute requiredRole="owner">
                      <SuppliersPage />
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
                            Go to Products & Inventory
                          </a>
                        </div>
                      </div>
                    </ProtectedRoute>
                  }
                />

                {/* Catch-all redirect */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
