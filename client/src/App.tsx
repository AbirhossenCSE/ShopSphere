import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { StoreSettingsProvider } from './context/StoreSettingsContext';
import { LanguageProvider } from './context/LanguageContext';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { StaffManagementPage } from './pages/StaffManagementPage';
import { ProductsPage } from './pages/ProductsPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { PosBillingPage } from './pages/PosBillingPage';
import { CustomersPage } from './pages/CustomersPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProductFormPage } from './pages/ProductFormPage';
import { ReportsPage } from './pages/ReportsPage';
import { StaffAuditPage } from './pages/StaffAuditPage';

const AppLayout: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const isLoginPage = location.pathname === '/login';

  // Dedicated full-screen layout for Login Page without dashboard chrome
  if (isLoginPage) {
    return (
      <main className="min-h-screen">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </main>
    );
  }

  return (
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
            <Route path="/login" element={<Navigate to="/" replace />} />

            {/* Products & Inventory (Protected for all authenticated staff) */}
            <Route
              path="/products"
              element={
                <ProtectedRoute>
                  <ProductsPage />
                </ProtectedRoute>
              }
            />

            {/* Add & Edit Product Pages (Owner only) */}
            <Route
              path="/products/new"
              element={
                <ProtectedRoute requiredRole="owner">
                  <ProductFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/products/:id/edit"
              element={
                <ProtectedRoute requiredRole="owner">
                  <ProductFormPage />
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
            {/* Staff Sales & Return Audit (Owner only) */}
            <Route
              path="/staff/audit"
              element={
                <ProtectedRoute requiredRole="owner">
                  <StaffAuditPage />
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

            {/* Customers & Loyalty Points Management */}
            <Route
              path="/customers"
              element={
                <ProtectedRoute>
                  <CustomersPage />
                </ProtectedRoute>
              }
            />

            {/* Business Reports & Financial Audit (Owner only) */}
            <Route
              path="/reports"
              element={
                <ProtectedRoute requiredRole="owner">
                  <ReportsPage />
                </ProtectedRoute>
              }
            />

            {/* User Profile & Account Settings (Protected for all authenticated staff) */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <ToastProvider>
        <StoreSettingsProvider>
          <LanguageProvider>
            <BrowserRouter>
              <AppLayout />
            </BrowserRouter>
          </LanguageProvider>
        </StoreSettingsProvider>
      </ToastProvider>
    </AuthProvider>
  );
};

export default App;
