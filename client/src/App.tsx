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
import { PosBillingPage } from './pages/PosBillingPage';
import { DashboardPage } from './pages/DashboardPage';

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
                {/* Store Overview & Analytics Dashboard */}
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/welcome" element={<HomePage />} />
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

                {/* POS Billing Counter Screen */}
                <Route
                  path="/pos"
                  element={
                    <ProtectedRoute>
                      <PosBillingPage />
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
