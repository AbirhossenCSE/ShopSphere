import React, { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  ProductDto,
  CategoryDto,
  SupplierDto,
  ProductProfitsReportData,
  StockAdditionsReportData,
  ProductStockAdditionSummary,
  ManualStockAdditionItem,
  DamageLossReportData,
  FinancialOverviewReportData,
  ProductReturnDto,
  ProductProfitReportItem,
} from '@shopsphere/shared';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Package,
  AlertTriangle,
  RotateCcw,
  Calendar,
  Search,
  Filter,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Truck,
  Building2,
  Trash2,
  Sparkles,
  Phone,
  Layers,
  CheckCircle2,
  X,
  FileText,
  Clock,
  Boxes,
  HelpCircle,
  Tag,
  ShieldCheck,
  Percent,
  Download,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { exportToCSV } from '../utils/exportCsv';

export const ReportsPage: React.FC = () => {
  const { toast, confirm } = useToast();
  const { t, language } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'profits';

  // Date Range Filter States
  const [datePreset, setDatePreset] = useState<'today' | '7days' | 'month' | 'all' | 'custom'>('month');
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(1); // 1st day of current month
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState<string>(() => new Date().toISOString().slice(0, 10));

  // Loading States
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // Core Data States
  const [overviewData, setOverviewData] = useState<FinancialOverviewReportData | null>(null);
  const [profitsData, setProfitsData] = useState<ProductProfitsReportData | null>(null);
  const [stockAdditionsData, setStockAdditionsData] = useState<StockAdditionsReportData | null>(null);
  const [damagesData, setDamagesData] = useState<DamageLossReportData | null>(null);
  const [returnsList, setReturnsList] = useState<ProductReturnDto[]>([]);

  // Search & Filter within Tab
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierDto[]>([]);

  // Returns Sub-tab: 'customer' vs 'supplier'
  const [returnsSubTab, setReturnsSubTab] = useState<'customer' | 'supplier'>('customer');

  // Purchases Sub-tab: 'summary' vs 'restocks' vs 'new_products' vs 'manual'
  const [purchasesSubTab, setPurchasesSubTab] = useState<'summary' | 'restocks' | 'new_products' | 'manual'>('summary');

  // Modals
  const [isDamageModalOpen, setIsDamageModalOpen] = useState<boolean>(false);
  const [damageForm, setDamageForm] = useState({
    productId: '',
    qtyLost: 1,
    reason: 'Broken packaging / Damaged on shelf',
  });

  const [isCustomerReturnModalOpen, setIsCustomerReturnModalOpen] = useState<boolean>(false);
  const [customerReturnForm, setCustomerReturnForm] = useState({
    productId: '',
    quantity: 1,
    unitPrice: 0,
    totalAmount: 0,
    customerPhone: '',
    invoiceNo: '',
    condition: 'resellable' as 'resellable' | 'damaged' | 'expired',
    restockToInventory: true,
    reason: 'Customer returned product',
  });

  const [isSupplierReturnModalOpen, setIsSupplierReturnModalOpen] = useState<boolean>(false);
  const [supplierReturnForm, setSupplierReturnForm] = useState({
    productId: '',
    supplierId: '',
    quantity: 1,
    unitPrice: 0,
    totalAmount: 0,
    batchNo: '',
    expiryDate: '',
    reason: 'Expired product returned to vendor',
  });

  // Handle Preset Date Filter Change
  const handlePresetChange = (preset: 'today' | '7days' | 'month' | 'all' | 'custom') => {
    setDatePreset(preset);
    const now = new Date();

    if (preset === 'today') {
      const todayStr = now.toISOString().slice(0, 10);
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (preset === '7days') {
      const past = new Date();
      past.setDate(past.getDate() - 7);
      setStartDate(past.toISOString().slice(0, 10));
      setEndDate(now.toISOString().slice(0, 10));
    } else if (preset === 'month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(firstDay.toISOString().slice(0, 10));
      setEndDate(now.toISOString().slice(0, 10));
    } else if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    }
  };

  // Fetch initial master lists (products, categories, suppliers)
  useEffect(() => {
    Promise.all([
      api.get('/categories').then((r) => setCategories(r.data.data || [])).catch(() => {}),
      api.get('/products', { params: { limit: 200 } }).then((r) => setProducts(r.data.data?.items || [])).catch(() => {}),
      api.get('/suppliers').then((r) => setSuppliers(r.data.data || [])).catch(() => {}),
    ]);
  }, []);

  // Fetch Reports Data when Date or Tab changes
  const fetchReportData = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      // Always fetch high-level financial overview
      const [overviewRes] = await Promise.all([
        api.get('/reports/financial-overview', { params }),
      ]);
      setOverviewData(overviewRes.data.data);

      if (currentTab === 'profits') {
        const profitsRes = await api.get('/reports/product-profits', { params });
        setProfitsData(profitsRes.data.data);
      } else if (currentTab === 'purchases') {
        const stockRes = await api.get('/reports/stock-additions', { params });
        setStockAdditionsData(stockRes.data.data);
      } else if (currentTab === 'damages') {
        const damagesRes = await api.get('/reports/damages', { params });
        setDamagesData(damagesRes.data.data);
      } else if (currentTab === 'returns') {
        const returnsRes = await api.get('/returns', { params: { limit: 100 } });
        setReturnsList(returnsRes.data.data?.items || []);
      }
    } catch (err: any) {
      console.error('Failed to load report data', err);
      toast.error(err.response?.data?.message || 'Failed to fetch business reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportData();
  }, [currentTab, startDate, endDate]);

  // Tab 1: Filtered Profits List
  const filteredProfitItems = useMemo(() => {
    if (!profitsData?.items) return [];
    return profitsData.items.filter((item) => {
      const matchesCategory =
        categoryFilter === 'all' || item.categoryId === categoryFilter;
      if (!matchesCategory) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.categoryName?.toLowerCase().includes(q)
      );
    });
  }, [profitsData, searchQuery, categoryFilter]);

  // Tab 2: Filtered Product-wise Stock Additions Summary ("kon product kototuku add kora holo")
  const filteredProductSummaries = useMemo(() => {
    if (!stockAdditionsData?.productSummaries) return [];
    if (!searchQuery.trim()) return stockAdditionsData.productSummaries;
    const q = searchQuery.toLowerCase().trim();
    return stockAdditionsData.productSummaries.filter(
      (p) =>
        p.productName.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryName?.toLowerCase().includes(q)
    );
  }, [stockAdditionsData, searchQuery]);

  // Tab 2: Filtered Stock In Items (PO & Direct Restocks)
  const filteredStockAdditions = useMemo(() => {
    if (!stockAdditionsData?.restockItems) return [];
    if (!searchQuery.trim()) return stockAdditionsData.restockItems;
    const q = searchQuery.toLowerCase().trim();
    return stockAdditionsData.restockItems.filter(
      (it) =>
        it.productName.toLowerCase().includes(q) ||
        it.sku.toLowerCase().includes(q) ||
        it.supplierName?.toLowerCase().includes(q) ||
        it.refId?.toLowerCase().includes(q)
    );
  }, [stockAdditionsData, searchQuery]);

  // Tab 2: Filtered New Products
  const filteredNewProducts = useMemo(() => {
    if (!stockAdditionsData?.newProducts) return [];
    if (!searchQuery.trim()) return stockAdditionsData.newProducts;
    const q = searchQuery.toLowerCase().trim();
    return stockAdditionsData.newProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryName?.toLowerCase().includes(q)
    );
  }, [stockAdditionsData, searchQuery]);

  // Tab 2: Filtered Manual Stock Adjustments (+ Add Stock)
  const filteredManualAdjustments = useMemo(() => {
    if (!stockAdditionsData?.manualAdjustments) return [];
    if (!searchQuery.trim()) return stockAdditionsData.manualAdjustments;
    const q = searchQuery.toLowerCase().trim();
    return stockAdditionsData.manualAdjustments.filter(
      (m) =>
        m.productName.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        m.reason?.toLowerCase().includes(q) ||
        m.user?.toLowerCase().includes(q)
    );
  }, [stockAdditionsData, searchQuery]);

  // Tab 3: Filtered Damages
  const filteredDamages = useMemo(() => {
    if (!damagesData?.items) return [];
    if (!searchQuery.trim()) return damagesData.items;
    const q = searchQuery.toLowerCase().trim();
    return damagesData.items.filter(
      (d) =>
        d.productName.toLowerCase().includes(q) ||
        d.sku.toLowerCase().includes(q) ||
        d.reason.toLowerCase().includes(q)
    );
  }, [damagesData, searchQuery]);

  // Tab 4: Filtered Returns
  const filteredCustomerReturns = useMemo(() => {
    return returnsList.filter((r) => r.returnType === 'customer_return');
  }, [returnsList]);

  const filteredSupplierReturns = useMemo(() => {
    return returnsList.filter((r) => r.returnType === 'supplier_return');
  }, [returnsList]);

  // Action: Record Damage / Loss
  const handleOpenDamageModal = () => {
    setDamageForm({
      productId: products[0]?._id || '',
      qtyLost: 1,
      reason: 'Broken packaging / Damaged on shelf',
    });
    setIsDamageModalOpen(true);
  };

  const handleSaveDamage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!damageForm.productId) {
      toast.error('Please select a product');
      return;
    }
    if (damageForm.qtyLost <= 0) {
      toast.error('Lost quantity must be greater than 0');
      return;
    }

    try {
      setActionLoading(true);
      await api.post('/inventory/adjust', {
        productId: damageForm.productId,
        qtyChange: -Math.abs(damageForm.qtyLost),
        reason: damageForm.reason.trim() || 'Damaged product loss deduction',
      });

      toast.success('Stock damage recorded successfully and inventory deducted');
      setIsDamageModalOpen(false);
      fetchReportData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to record damage');
    } finally {
      setActionLoading(false);
    }
  };

  // Action: Record Customer Return
  const handleOpenCustomerReturnModal = () => {
    const defaultProd = products[0];
    setCustomerReturnForm({
      productId: defaultProd?._id || '',
      quantity: 1,
      unitPrice: defaultProd?.sellingPrice || 0,
      totalAmount: defaultProd?.sellingPrice || 0,
      customerPhone: '',
      invoiceNo: '',
      condition: 'resellable',
      restockToInventory: true,
      reason: 'Customer returned item',
    });
    setIsCustomerReturnModalOpen(true);
  };

  const handleSaveCustomerReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerReturnForm.productId) {
      toast.error('Please select a product');
      return;
    }
    if (customerReturnForm.quantity <= 0) {
      toast.error('Returned quantity must be greater than 0');
      return;
    }

    try {
      setActionLoading(true);
      await api.post('/returns', {
        returnType: 'customer_return',
        productId: customerReturnForm.productId,
        quantity: customerReturnForm.quantity,
        unitPrice: customerReturnForm.unitPrice,
        totalAmount: customerReturnForm.totalAmount,
        customerPhone: customerReturnForm.customerPhone.trim() || undefined,
        invoiceNo: customerReturnForm.invoiceNo.trim() || undefined,
        condition: customerReturnForm.condition,
        restockToInventory: customerReturnForm.restockToInventory,
        reason: customerReturnForm.reason.trim() || 'Customer returned product',
      });

      toast.success('Customer return recorded successfully');
      setIsCustomerReturnModalOpen(false);
      fetchReportData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to record customer return');
    } finally {
      setActionLoading(false);
    }
  };

  // Action: Return Expired Goods to Supplier
  const handleOpenSupplierReturnModal = () => {
    const defaultProd = products[0];
    const defaultSup = suppliers[0];
    setSupplierReturnForm({
      productId: defaultProd?._id || '',
      supplierId: defaultSup?._id || '',
      quantity: 1,
      unitPrice: defaultProd?.purchasePrice || 0,
      totalAmount: defaultProd?.purchasePrice || 0,
      batchNo: defaultProd?.batchNo || '',
      expiryDate: defaultProd?.expDate ? new Date(defaultProd.expDate).toISOString().slice(0, 10) : '',
      reason: 'Expired / near-expiry returned to vendor for credit',
    });
    setIsSupplierReturnModalOpen(true);
  };

  const handleSaveSupplierReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierReturnForm.productId) {
      toast.error('Please select a product');
      return;
    }
    if (supplierReturnForm.quantity <= 0) {
      toast.error('Return quantity must be greater than 0');
      return;
    }

    try {
      setActionLoading(true);
      await api.post('/returns', {
        returnType: 'supplier_return',
        productId: supplierReturnForm.productId,
        supplierId: supplierReturnForm.supplierId || undefined,
        quantity: supplierReturnForm.quantity,
        unitPrice: supplierReturnForm.unitPrice,
        totalAmount: supplierReturnForm.totalAmount,
        batchNo: supplierReturnForm.batchNo.trim() || undefined,
        expiryDate: supplierReturnForm.expiryDate || undefined,
        reason: supplierReturnForm.reason.trim() || 'Expired return to supplier',
      });

      toast.success('Expired product returned to supplier and stock updated');
      setIsSupplierReturnModalOpen(false);
      fetchReportData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to record supplier return');
    } finally {
      setActionLoading(false);
    }
  };

  // Delete Return Record (Owner only)
  const handleDeleteReturn = async (returnDoc: ProductReturnDto) => {
    const isConfirmed = await confirm({
      title: 'Delete Return Record',
      message: `Are you sure you want to delete this return record for "${returnDoc.productName}"?`,
      confirmText: 'Delete Record',
      type: 'danger',
    });
    if (!isConfirmed) return;

    try {
      await api.delete(`/returns/${returnDoc._id}`);
      toast.success('Return record deleted');
      fetchReportData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete return');
    }
  };

  // Action 1: Export Full Business Report (Top Button)
  const handleExportFullReport = () => {
    const dateSuffix = `${startDate || 'all'}_to_${endDate || 'today'}`;

    if (currentTab === 'profits') {
      const allItems = profitsData?.items || [];
      if (!allItems.length) {
        toast.error('No profit records available to export for this period');
        return;
      }
      exportToCSV(
        `ShopSphere_Full_Business_Sales_Report_${dateSuffix}.csv`,
        [
          'Product Name',
          'SKU',
          'Category',
          'Units Sold',
          'Unit',
          'Selling Price (BDT)',
          'Cost Price (BDT)',
          'Total Revenue (BDT)',
          'Total Cost (BDT)',
          'Gross Profit (BDT)',
          'Profit Margin (%)',
        ],
        allItems.map((item) => [
          item.name,
          item.sku,
          item.categoryName || '-',
          item.unitsSold,
          item.unit,
          item.sellingPrice.toFixed(2),
          item.purchaseCost.toFixed(2),
          item.totalRevenue.toFixed(2),
          item.totalCost.toFixed(2),
          item.grossProfit.toFixed(2),
          `${item.profitMarginPercent}%`,
        ])
      );
      toast.success(
        language === 'bn'
          ? 'সার্বিক সেলস ও আর্থিক রিপোর্ট CSV ডাউনলোড হয়েছে'
          : 'Full business sales report downloaded successfully'
      );
    } else {
      handleExportCurrentReport();
    }
  };

  // Action 2: Export Filtered Products (Filter Bar Button)
  const handleExportFilteredReport = () => {
    const dateSuffix = `${startDate || 'all'}_to_${endDate || 'today'}`;
    const activeCatObj = categories.find((c) => c._id === categoryFilter);
    const catLabel = activeCatObj ? activeCatObj.name.replace(/[^a-zA-Z0-9_-]/g, '_') : 'all_categories';

    if (!filteredProfitItems.length) {
      toast.error('No filtered products available to export');
      return;
    }

    exportToCSV(
      `ShopSphere_Filtered_Sales_${catLabel}_${dateSuffix}.csv`,
      [
        'Product Name',
        'SKU',
        'Category',
        'Units Sold',
        'Unit',
        'Selling Price (BDT)',
        'Cost Price (BDT)',
        'Total Revenue (BDT)',
        'Total Cost (BDT)',
        'Gross Profit (BDT)',
        'Profit Margin (%)',
      ],
      filteredProfitItems.map((item) => [
        item.name,
        item.sku,
        item.categoryName || '-',
        item.unitsSold,
        item.unit,
        item.sellingPrice.toFixed(2),
        item.purchaseCost.toFixed(2),
        item.totalRevenue.toFixed(2),
        item.totalCost.toFixed(2),
        item.grossProfit.toFixed(2),
        `${item.profitMarginPercent}%`,
      ])
    );
    toast.success(
      language === 'bn'
        ? `ফিল্টার করা ${filteredProfitItems.length}টি পণ্যের তালিকা ডাউনলোড হয়েছে`
        : `Filtered ${filteredProfitItems.length} products report downloaded`
    );
  };

  // Action 3: Export Ledger Table (Table Header Button)
  const handleExportTableReport = () => {
    const dateSuffix = `${startDate || 'all'}_to_${endDate || 'today'}`;

    if (!filteredProfitItems.length) {
      toast.error('No table data to export');
      return;
    }

    exportToCSV(
      `ShopSphere_Product_Profit_Ledger_${dateSuffix}.csv`,
      [
        'SL',
        'Product Name',
        'SKU',
        'Category',
        'Units Sold',
        'Unit',
        'Selling Price (BDT)',
        'Cost Price (BDT)',
        'Total Revenue (BDT)',
        'Total Cost (BDT)',
        'Gross Profit (BDT)',
        'Profit Margin (%)',
      ],
      filteredProfitItems.map((item, idx) => [
        idx + 1,
        item.name,
        item.sku,
        item.categoryName || '-',
        item.unitsSold,
        item.unit,
        item.sellingPrice.toFixed(2),
        item.purchaseCost.toFixed(2),
        item.totalRevenue.toFixed(2),
        item.totalCost.toFixed(2),
        item.grossProfit.toFixed(2),
        `${item.profitMarginPercent}%`,
      ])
    );
    toast.success(
      language === 'bn'
        ? 'লেজার টেবিলের তালিকা CSV ফাইলে ডাউনলোড হয়েছে'
        : 'Ledger table downloaded successfully'
    );
  };

  // Action: Export Active Report Data as CSV
  const handleExportCurrentReport = () => {
    const dateSuffix = `${startDate || 'all'}_to_${endDate || 'today'}`;

    if (currentTab === 'profits') {
      if (!filteredProfitItems.length) {
        toast.error('No profit records available to export for this period');
        return;
      }
      exportToCSV(
        `ShopSphere_Sales_Profit_Report_${dateSuffix}.csv`,
        [
          'Product Name',
          'SKU',
          'Category',
          'Units Sold',
          'Unit',
          'Selling Price (BDT)',
          'Cost Price (BDT)',
          'Total Revenue (BDT)',
          'Total Cost (BDT)',
          'Gross Profit (BDT)',
          'Profit Margin (%)',
        ],
        filteredProfitItems.map((item) => [
          item.name,
          item.sku,
          item.categoryName || '-',
          item.unitsSold,
          item.unit,
          item.sellingPrice.toFixed(2),
          item.purchaseCost.toFixed(2),
          item.totalRevenue.toFixed(2),
          item.totalCost.toFixed(2),
          item.grossProfit.toFixed(2),
          `${item.profitMarginPercent}%`,
        ])
      );
      toast.success('Sales & Profit CSV report downloaded successfully');
    } else if (currentTab === 'purchases') {
      if (purchasesSubTab === 'summary') {
        if (!filteredProductSummaries.length) {
          toast.error('No stock additions summary records to export');
          return;
        }
        exportToCSV(
          `ShopSphere_Stock_Additions_Summary_${dateSuffix}.csv`,
          [
            'Product Name',
            'SKU',
            'Category',
            'Total Added Qty',
            'Unit',
            'Unit Cost (BDT)',
            'Total Value Added (BDT)',
            'Restock Qty',
            'Manual Added Qty',
          ],
          filteredProductSummaries.map((p) => [
            p.productName,
            p.sku,
            p.categoryName || '-',
            p.totalQtyAdded,
            p.unit,
            p.unitCost.toFixed(2),
            p.totalCostAdded.toFixed(2),
            p.restockQty,
            p.manualAdjustmentQty,
          ])
        );
        toast.success('Stock Additions Summary CSV downloaded successfully');
      } else if (purchasesSubTab === 'restocks') {
        if (!filteredStockAdditions.length) {
          toast.error('No purchase order restock records to export');
          return;
        }
        exportToCSV(
          `ShopSphere_Purchase_Orders_Restocks_${dateSuffix}.csv`,
          [
            'Product Name',
            'SKU',
            'Supplier',
            'Ref / PO Number',
            'Date',
            'Added Qty',
            'Unit Cost (BDT)',
            'Total Cost (BDT)',
          ],
          filteredStockAdditions.map((it) => [
            it.productName,
            it.sku,
            it.supplierName || '-',
            it.refId || '-',
            new Date(it.date).toLocaleDateString(),
            it.qtyAdded,
            it.unitCost.toFixed(2),
            it.totalCost.toFixed(2),
          ])
        );
        toast.success('Purchase Orders CSV downloaded successfully');
      } else if (purchasesSubTab === 'new_products') {
        if (!filteredNewProducts.length) {
          toast.error('No new products added in this period to export');
          return;
        }
        exportToCSV(
          `ShopSphere_New_Products_Catalog_${dateSuffix}.csv`,
          [
            'Product Name',
            'SKU',
            'Category',
            'Initial Stock',
            'Cost Price (BDT)',
            'Selling Price (BDT)',
            'Total Initial Cost (BDT)',
            'Created Date',
          ],
          filteredNewProducts.map((p) => [
            p.name,
            p.sku,
            p.categoryName || '-',
            p.initialStock,
            p.purchasePrice.toFixed(2),
            p.sellingPrice.toFixed(2),
            p.totalInitialCost.toFixed(2),
            new Date(p.createdAt).toLocaleDateString(),
          ])
        );
        toast.success('New Products Catalog CSV downloaded successfully');
      } else {
        if (!filteredManualAdjustments.length) {
          toast.error('No manual stock adjustments to export');
          return;
        }
        exportToCSV(
          `ShopSphere_Manual_Stock_Adjustments_${dateSuffix}.csv`,
          [
            'Product Name',
            'SKU',
            'Added Qty',
            'Unit Cost (BDT)',
            'Total Value (BDT)',
            'Reason',
            'User',
            'Date',
          ],
          filteredManualAdjustments.map((m) => [
            m.productName,
            m.sku,
            m.qtyAdded,
            m.unitCost.toFixed(2),
            m.totalCost.toFixed(2),
            m.reason || '-',
            m.user || '-',
            new Date(m.date).toLocaleDateString(),
          ])
        );
        toast.success('Manual Stock Adjustments CSV downloaded successfully');
      }
    } else if (currentTab === 'damages') {
      if (!filteredDamages.length) {
        toast.error('No damage records to export');
        return;
      }
      exportToCSV(
        `ShopSphere_Stock_Damages_Loss_${dateSuffix}.csv`,
        [
          'Product Name',
          'SKU',
          'Qty Lost',
          'Unit Cost (BDT)',
          'Total Loss (BDT)',
          'Reason',
          'Reported Date',
          'Reported By',
        ],
        filteredDamages.map((d) => [
          d.productName,
          d.sku,
          d.qtyLost,
          d.unitCost.toFixed(2),
          d.totalLoss.toFixed(2),
          d.reason,
          new Date(d.date).toLocaleDateString(),
          d.userName || 'Store Manager',
        ])
      );
      toast.success('Stock Damages CSV downloaded successfully');
    } else if (currentTab === 'returns') {
      if (returnsSubTab === 'customer') {
        if (!filteredCustomerReturns.length) {
          toast.error('No customer return records to export');
          return;
        }
        exportToCSV(
          `ShopSphere_Customer_Returns_${dateSuffix}.csv`,
          [
            'Invoice No',
            'Return Date',
            'Product Name',
            'SKU',
            'Quantity',
            'Unit Price (BDT)',
            'Refunded Total (BDT)',
            'Reason',
            'Condition',
            'Restocked',
            'Customer Phone',
          ],
          filteredCustomerReturns.map((r) => [
            r.invoiceNo || '-',
            new Date(r.createdAt).toLocaleDateString(),
            r.productName,
            r.sku,
            r.quantity,
            r.unitPrice.toFixed(2),
            r.totalAmount.toFixed(2),
            r.reason || '-',
            r.condition || '-',
            r.restockedToInventory ? 'Yes' : 'No',
            r.customerPhone || '-',
          ])
        );
        toast.success('Customer Returns CSV downloaded successfully');
      } else {
        if (!filteredSupplierReturns.length) {
          toast.error('No supplier return records to export');
          return;
        }
        exportToCSV(
          `ShopSphere_Supplier_Returns_${dateSuffix}.csv`,
          [
            'Product Name',
            'SKU',
            'Supplier',
            'Batch No',
            'Expiry Date',
            'Quantity',
            'Unit Cost (BDT)',
            'Total Value (BDT)',
            'Reason',
            'Date',
          ],
          filteredSupplierReturns.map((r) => [
            r.productName,
            r.sku,
            r.supplierName || '-',
            r.batchNo || '-',
            r.expiryDate ? new Date(r.expiryDate).toLocaleDateString() : '-',
            r.quantity,
            r.unitPrice.toFixed(2),
            r.totalAmount.toFixed(2),
            r.reason || '-',
            new Date(r.createdAt).toLocaleDateString(),
          ])
        );
        toast.success('Supplier Returns CSV downloaded successfully');
      }
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
      {/* ========================================================================= */}
      {/* 1. TOP HEADER & DATE RANGE FILTER BAR                                     */}
      {/* ========================================================================= */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold shadow-sm shrink-0">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Business Reports & Financial Audit
              </h1>
              <p className="text-sm text-slate-500 font-medium">
                Sales profit analysis, stock additions, damaged goods, customer & expired vendor returns
              </p>
            </div>
          </div>
        </div>

        {/* Date Filter Pills & Export Action */}
        <div className="flex items-center gap-2 self-start xl:self-auto overflow-x-auto max-w-full pb-1 xl:pb-0 shrink-0">
          <div className="inline-flex items-center whitespace-nowrap gap-1 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs shrink-0">
            {(['today', '7days', 'month', 'all'] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handlePresetChange(preset)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  datePreset === preset
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {preset === 'today' && 'Today'}
                {preset === '7days' && 'Last 7 Days'}
                {preset === 'month' && 'This Month'}
                {preset === 'all' && 'All Time'}
              </button>
            ))}

            {/* Custom Date Pickers */}
            <div className="inline-flex items-center gap-1 pl-2 border-l border-slate-200 shrink-0">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setDatePreset('custom');
                  setStartDate(e.target.value);
                }}
                className="text-xs bg-slate-50 px-2 py-1 rounded-lg border border-slate-200 text-slate-700 font-medium focus:outline-none"
              />
              <span className="text-slate-400 text-xs">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setDatePreset('custom');
                  setEndDate(e.target.value);
                }}
                className="text-xs bg-slate-50 px-2 py-1 rounded-lg border border-slate-200 text-slate-700 font-medium focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportFullReport}
            className="px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            title={language === 'bn' ? 'সার্বিক সেলস ও আর্থিক রিপোর্ট CSV ডাউনলোড (সকল পণ্য ও মোট লাভ-ক্ষতি)' : 'Export Full Business Sales & Financial Report (All products)'}
          >
            <Download className="w-4 h-4" />
            <span>{language === 'bn' ? 'সার্বিক রিপোর্ট CSV' : 'Export Full Report'}</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. TOP EXECUTIVE FINANCIAL KPI METRIC CARDS                                */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Sales Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Total Sales Revenue
            </p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">
              ৳{(overviewData?.totalSalesRevenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-[11px] text-slate-500 mt-1 font-medium">
              Cost of goods: ৳{(overviewData?.totalCostOfGoodsSold || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        {/* Card 2: Net Gross Profit */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
              Net Gross Profit
            </p>
            <h3 className="text-2xl font-black text-emerald-700 mt-1">
              ৳{(overviewData?.netGrossProfit || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </h3>
            <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 mt-1">
              <TrendingUp className="w-3 h-3" />
              <span>{overviewData?.overallProfitMargin || 0}% overall margin</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        {/* Card 3: Stock Procurement / Restock */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
              Stock In / Purchases
            </p>
            <h3 className="text-2xl font-black text-indigo-700 mt-1">
              ৳{(overviewData?.totalRestockProcurement || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-[11px] text-slate-500 mt-1 font-medium">
              Sitting inventory: ৳{(overviewData?.currentInventoryCostValuation || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Truck className="w-6 h-6" />
          </div>
        </div>

        {/* Card 4: Damages & Returns Loss */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-rose-600 uppercase tracking-wider">
              Damage & Returns
            </p>
            <h3 className="text-2xl font-black text-rose-700 mt-1">
              ৳{((overviewData?.totalDamageLoss || 0) + (overviewData?.totalCustomerReturnsRefunded || 0)).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-[11px] text-rose-600/80 mt-1 font-medium">
              Damage loss: ৳{(overviewData?.totalDamageLoss || 0).toFixed(2)}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* VIEW 1: PRODUCT SALES & PROFIT REPORT                                     */}
      {/* ========================================================================= */}
      {currentTab === 'profits' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Search & Category Filter Bar */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search products by name or SKU..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleExportFilteredReport}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title={language === 'bn' ? 'সার্চ ও ফিল্টার করা পণ্যের তালিকা CSV ডাউনলোড' : 'Export Filtered & Searched Products List (CSV)'}
              >
                <Download className="w-4 h-4" />
                <span>{language === 'bn' ? 'ফিল্টার্ড তালিকা CSV' : 'Export Filtered'}</span>
              </button>
            </div>
          </div>

          {/* Product Profit Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <span className="font-extrabold text-xs text-slate-700 uppercase tracking-wider">
                Product Sales & Profit Ledger ({filteredProfitItems.length} Products Sold)
              </span>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-500 hidden sm:inline">
                  Sorted by highest gross profit
                </span>
                <button
                  type="button"
                  onClick={handleExportTableReport}
                  className="px-2.5 py-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 flex items-center gap-1 cursor-pointer transition-colors"
                  title={language === 'bn' ? 'নিচের লেজার টেবিলের সিরিয়ালসহ সম্পূর্ণ ডেটা CSV ডাউনলোড' : 'Export this Ledger Table Data (CSV)'}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'টেবিল লেজার CSV' : 'Table Ledger CSV'}</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-4">Product & Category</th>
                    <th className="py-3 px-4 text-right">Units Sold</th>
                    <th className="py-3 px-4 text-right">Sell Price</th>
                    <th className="py-3 px-4 text-right">Cost Price</th>
                    <th className="py-3 px-4 text-right">Total Revenue (৳)</th>
                    <th className="py-3 px-4 text-right">Total Cost (৳)</th>
                    <th className="py-3 px-4 text-right">Gross Profit (৳)</th>
                    <th className="py-3 px-4 text-right">Margin %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        Loading profit reports...
                      </td>
                    </tr>
                  ) : filteredProfitItems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        No sales found for the selected period
                      </td>
                    </tr>
                  ) : (
                    filteredProfitItems.map((item) => (
                      <tr key={item.productId} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{item.name}</div>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                            <span className="font-mono">{item.sku}</span>
                            <span>•</span>
                            <span className="bg-slate-100 px-1.5 py-0.2 rounded text-slate-600 font-medium">
                              {item.categoryName}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-slate-800">
                          {item.unitsSold} {item.unit}
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-slate-600">
                          ৳{item.sellingPrice.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-slate-500">
                          ৳{item.purchaseCost.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right font-black text-slate-900">
                          ৳{item.totalRevenue.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-slate-600">
                          ৳{item.totalCost.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-lg font-black ${
                              item.grossProfit >= 0
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-rose-50 text-rose-800 border border-rose-200'
                            }`}
                          >
                            ৳{item.grossProfit.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-extrabold text-emerald-700">
                          {item.profitMarginPercent}%
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 2: PURCHASES & STOCK ADDITIONS REPORT                                */}
      {/* ========================================================================= */}
      {currentTab === 'purchases' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          {/* Summary Mini Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-emerald-200 shadow-xs">
              <span className="text-[11px] font-bold text-emerald-600 uppercase">Total Units Added</span>
              <h4 className="text-xl font-black text-emerald-800 mt-1">
                +{stockAdditionsData?.summary.totalUnitsAdded || 0}
              </h4>
              <p className="text-[11px] text-emerald-600/80 mt-0.5">
                Across {stockAdditionsData?.summary.uniqueProductsCount || 0} distinct products
              </p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase">PO & Restocks</span>
              <h4 className="text-xl font-black text-slate-900 mt-1">
                ৳{(stockAdditionsData?.summary.totalRestockCost || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {stockAdditionsData?.summary.totalRestockUnits || 0} units from suppliers
              </p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-bold text-indigo-600 uppercase">New Products Capital</span>
              <h4 className="text-xl font-black text-indigo-800 mt-1">
                ৳{(stockAdditionsData?.summary.newProductsInitialCost || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </h4>
              <p className="text-[11px] text-indigo-600/80 mt-0.5">
                {stockAdditionsData?.summary.newProductsCount || 0} newly registered products
              </p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-amber-200 shadow-xs">
              <span className="text-[11px] font-bold text-amber-700 uppercase">Manual Stock (+)</span>
              <h4 className="text-xl font-black text-amber-800 mt-1">
                ৳{(stockAdditionsData?.summary.manualAdjustmentCost || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </h4>
              <p className="text-[11px] text-amber-700/80 mt-0.5">
                {stockAdditionsData?.summary.manualAdjustmentUnits || 0} units manually added
              </p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-bold text-purple-600 uppercase">Grand Total Procurement</span>
              <h4 className="text-xl font-black text-purple-800 mt-1">
                ৳{(stockAdditionsData?.summary.grandTotalProcurementCost || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </h4>
              <p className="text-[11px] text-purple-600/80 mt-0.5">
                Total cash spent on stock intake
              </p>
            </div>
          </div>

          {/* Sub-tab Switcher for Purchases / Stock In */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setPurchasesSubTab('summary')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                purchasesSubTab === 'summary'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              <Boxes className="w-4 h-4" />
              <span>Product-wise Summary ({stockAdditionsData?.summary.uniqueProductsCount || 0})</span>
            </button>

            <button
              type="button"
              onClick={() => setPurchasesSubTab('restocks')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                purchasesSubTab === 'restocks'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              <Truck className="w-4 h-4" />
              <span>Supplier Restock Invoices ({stockAdditionsData?.restockItems?.length || 0})</span>
            </button>

            <button
              type="button"
              onClick={() => setPurchasesSubTab('new_products')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                purchasesSubTab === 'new_products'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>New Product Registrations ({stockAdditionsData?.newProducts?.length || 0})</span>
            </button>

            <button
              type="button"
              onClick={() => setPurchasesSubTab('manual')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                purchasesSubTab === 'manual'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>Manual Stock Additions ({stockAdditionsData?.manualAdjustments?.length || 0})</span>
            </button>
          </div>

          {/* SUB-VIEW 1: Product-wise Aggregated Stock Additions ("kon product kototuku add kora holo") */}
          {purchasesSubTab === 'summary' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in duration-100">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <Boxes className="w-4 h-4 text-emerald-600" />
                  <div>
                    <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">
                      Product-wise Added Stock Summary
                    </h4>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Aggregated stock quantity added and procurement expenditure per product in selected period
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-slate-500 bg-white border border-slate-200 px-3 py-1 rounded-xl shadow-2xs">
                  Total {filteredProductSummaries.length} Products
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">Product Name & Category</th>
                      <th className="py-3 px-4 text-right">Total Added Quantity</th>
                      <th className="py-3 px-4">Intake Sources</th>
                      <th className="py-3 px-4 text-right">Wholesale Rate (৳)</th>
                      <th className="py-3 px-4 text-right">Total Spent (৳)</th>
                      <th className="py-3 px-4 text-right">Current Shop Stock</th>
                      <th className="py-3 px-4">Last Added Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          Loading product additions summary...
                        </td>
                      </tr>
                    ) : filteredProductSummaries.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          No product stock additions found in this date period
                        </td>
                      </tr>
                    ) : (
                      filteredProductSummaries.map((p) => (
                        <tr key={p.productId} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-slate-900 block">{p.productName}</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="font-mono text-[10px] text-slate-400">{p.sku}</span>
                              <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                                {p.categoryName || 'General'}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-50 text-emerald-700 font-black text-sm border border-emerald-200/60">
                              +{p.totalQtyAdded} <span className="text-xs font-semibold">{p.unit}</span>
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center flex-wrap gap-1.5">
                              {p.restockQty > 0 && (
                                <span className="inline-flex items-center gap-1 text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-lg font-medium border border-slate-200">
                                  <Truck className="w-3 h-3 text-slate-500" />
                                  PO Restock: <b>+{p.restockQty}</b>
                                </span>
                              )}
                              {p.newProductInitialQty > 0 && (
                                <span className="inline-flex items-center gap-1 text-[11px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-lg font-medium border border-indigo-200">
                                  <Sparkles className="w-3 h-3 text-indigo-500" />
                                  New Product: <b>+{p.newProductInitialQty}</b>
                                </span>
                              )}
                              {p.manualAdjustmentQty > 0 && (
                                <span className="inline-flex items-center gap-1 text-[11px] bg-amber-50 text-amber-800 px-2 py-0.5 rounded-lg font-medium border border-amber-200">
                                  <Plus className="w-3 h-3 text-amber-600" />
                                  Manual Add: <b>+{p.manualAdjustmentQty}</b>
                                </span>
                              )}
                              {p.restockQty === 0 && p.newProductInitialQty === 0 && p.manualAdjustmentQty === 0 && (
                                <span className="text-slate-400 text-[11px]">System Intake</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-semibold text-slate-600">
                            ৳{p.unitCost.toFixed(2)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-black text-slate-900 text-sm">
                            ৳{p.totalCostAdded.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                p.currentStock > 10
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : p.currentStock > 0
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {p.currentStock} {p.unit}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                            {p.lastAddedDate
                              ? new Date(p.lastAddedDate).toLocaleDateString('en-GB', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUB-VIEW 2: Restock Purchases per Product */}
          {purchasesSubTab === 'restocks' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in duration-100">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-emerald-600" />
                  <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">
                    Restock Purchases & Goods Intake ({filteredStockAdditions.length} Items)
                  </h4>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">Product Name</th>
                      <th className="py-3 px-4">Supplier / Vendor</th>
                      <th className="py-3 px-4 text-right">Quantity In</th>
                      <th className="py-3 px-4 text-right">Unit Purchase Rate</th>
                      <th className="py-3 px-4 text-right">Total Spent (৳)</th>
                      <th className="py-3 px-4">PO Reference</th>
                      <th className="py-3 px-4">Intake Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          Loading purchase additions...
                        </td>
                      </tr>
                    ) : filteredStockAdditions.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          No purchase order restocks recorded in this period
                        </td>
                      </tr>
                    ) : (
                      filteredStockAdditions.map((item) => (
                        <tr key={item._id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-900 block">{item.productName}</span>
                            <span className="font-mono text-[10px] text-slate-400">{item.sku}</span>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-700">
                            {item.supplierName}
                          </td>
                          <td className="py-3 px-4 text-right font-black text-emerald-700">
                            +{item.qtyAdded} {item.unit}
                          </td>
                          <td className="py-3 px-4 text-right font-medium text-slate-600">
                            ৳{item.unitCost.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-right font-black text-slate-900">
                            ৳{item.totalCost.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-[11px] text-slate-600">
                            {item.refId}
                          </td>
                          <td className="py-3 px-4 text-slate-500 text-[11px]">
                            {new Date(item.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUB-VIEW 3: Newly Added Products Initial Valuation */}
          {purchasesSubTab === 'new_products' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in duration-100">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-indigo-600" />
                  <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">
                    Newly Registered Products Initial Capital ({filteredNewProducts.length} Products)
                  </h4>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">New Product Name</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-right">Initial Opening Stock</th>
                      <th className="py-3 px-4 text-right">Purchase Price</th>
                      <th className="py-3 px-4 text-right">Selling Price</th>
                      <th className="py-3 px-4 text-right">Initial Capital Locked (৳)</th>
                      <th className="py-3 px-4">Added Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          Loading newly registered products...
                        </td>
                      </tr>
                    ) : filteredNewProducts.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          No new products added during this date range
                        </td>
                      </tr>
                    ) : (
                      filteredNewProducts.map((p) => (
                        <tr key={p._id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-900 block">{p.name}</span>
                            <span className="font-mono text-[10px] text-slate-400">{p.sku}</span>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-600">
                            {p.categoryName}
                          </td>
                          <td className="py-3 px-4 text-right font-black text-slate-900">
                            {p.initialStock} {p.unit}
                          </td>
                          <td className="py-3 px-4 text-right font-medium text-slate-600">
                            ৳{p.purchasePrice.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-right font-medium text-slate-600">
                            ৳{p.sellingPrice.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-right font-black text-indigo-700">
                            ৳{p.totalInitialCost.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-slate-500 text-[11px]">
                            {new Date(p.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUB-VIEW 4: Manual Stock Adjustments (+ Add Stock) */}
          {purchasesSubTab === 'manual' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in duration-100">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <Plus className="w-4 h-4 text-amber-600" />
                  <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">
                    Manual Positive Stock Adjustments Log ({filteredManualAdjustments.length} Records)
                  </h4>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">Product Name</th>
                      <th className="py-3 px-4 text-right">Added Quantity</th>
                      <th className="py-3 px-4 text-right">Wholesale Cost</th>
                      <th className="py-3 px-4 text-right">Total Added Value (৳)</th>
                      <th className="py-3 px-4">Reason / Notes</th>
                      <th className="py-3 px-4">Added By</th>
                      <th className="py-3 px-4">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          Loading manual adjustments...
                        </td>
                      </tr>
                    ) : filteredManualAdjustments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          No manual stock additions logged during this period
                        </td>
                      </tr>
                    ) : (
                      filteredManualAdjustments.map((m) => (
                        <tr key={m._id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-900 block">{m.productName}</span>
                            <span className="font-mono text-[10px] text-slate-400">{m.sku}</span>
                          </td>
                          <td className="py-3 px-4 text-right font-black text-amber-700">
                            +{m.qtyAdded} {m.unit}
                          </td>
                          <td className="py-3 px-4 text-right font-medium text-slate-600">
                            ৳{m.unitCost.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-right font-black text-slate-900">
                            ৳{m.totalCost.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {m.reason || 'Manual positive addition'}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-700">
                            {m.user || 'Staff'}
                          </td>
                          <td className="py-3 px-4 text-slate-500 text-[11px]">
                            {new Date(m.date).toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 3: DAMAGES & LOSSES REPORT                                           */}
      {/* ========================================================================= */}
      {currentTab === 'damages' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Top Damages Metric Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-rose-200 shadow-xs">
              <span className="text-[11px] font-bold text-rose-600 uppercase">Total Financial Damage</span>
              <h4 className="text-2xl font-black text-rose-700 mt-1">
                ৳{(damagesData?.summary.totalLossAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Calculated at product wholesale cost
              </p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase">Total Damaged Units</span>
              <h4 className="text-2xl font-black text-slate-900 mt-1">
                {damagesData?.summary.totalDamagedUnits || 0}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Products written off from active inventory
              </p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase">Damage Incidents</span>
              <h4 className="text-2xl font-black text-slate-900 mt-1">
                {damagesData?.summary.totalIncidents || 0}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Logged breakage & shelf spoilage events
              </p>
            </div>
          </div>

          {/* Damage Log Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">
                  Itemized Stock Damage & Loss Log ({filteredDamages.length} Records)
                </h4>
              </div>
              <button
                type="button"
                onClick={handleOpenDamageModal}
                className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Incident</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-4">Damaged Product</th>
                    <th className="py-3 px-4 text-right">Quantity Lost</th>
                    <th className="py-3 px-4 text-right">Unit Purchase Cost</th>
                    <th className="py-3 px-4 text-right">Total Loss (৳)</th>
                    <th className="py-3 px-4">Reported Reason</th>
                    <th className="py-3 px-4">Reported By</th>
                    <th className="py-3 px-4">Incident Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        Loading damage records...
                      </td>
                    </tr>
                  ) : filteredDamages.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        No damaged goods recorded in this period. Great inventory control!
                      </td>
                    </tr>
                  ) : (
                    filteredDamages.map((item) => (
                      <tr key={item._id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-900 block">{item.productName}</span>
                          <span className="font-mono text-[10px] text-slate-400">{item.sku}</span>
                        </td>
                        <td className="py-3 px-4 text-right font-black text-rose-700">
                          -{item.qtyLost} {item.unit}
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-slate-600">
                          ৳{item.unitCost.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right font-black text-rose-700">
                          ৳{item.totalLoss.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700">
                          {item.reason}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-600 text-[11px]">
                          {item.userName}
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-[11px]">
                          {new Date(item.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 4: CUSTOMER & EXPIRED SUPPLIER RETURNS                               */}
      {/* ========================================================================= */}
      {currentTab === 'returns' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Sub Tab Switcher */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => setReturnsSubTab('customer')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                returnsSubTab === 'customer'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
              <span>Customer Returns ({filteredCustomerReturns.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setReturnsSubTab('supplier')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                returnsSubTab === 'supplier'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Truck className="w-3.5 h-3.5 text-amber-400" />
              <span>Expired Goods Returned to Supplier ({filteredSupplierReturns.length})</span>
            </button>
          </div>

          {/* Sub-View A: Customer Returns */}
          {returnsSubTab === 'customer' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <span className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">
                  Customer Sales Returns & Refunds
                </span>
                <button
                  type="button"
                  onClick={handleOpenCustomerReturnModal}
                  className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Record Customer Return</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">Returned Product</th>
                      <th className="py-3 px-4 text-right">Quantity</th>
                      <th className="py-3 px-4 text-right">Refund Amount (৳)</th>
                      <th className="py-3 px-4">Customer Phone</th>
                      <th className="py-3 px-4">Invoice #</th>
                      <th className="py-3 px-4">Condition & Stock</th>
                      <th className="py-3 px-4">Reason</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {loading ? (
                      <tr>
                        <td colSpan={9} className="py-10 text-center text-slate-400">
                          Loading returns...
                        </td>
                      </tr>
                    ) : filteredCustomerReturns.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-10 text-center text-slate-400">
                          No customer returns logged yet
                        </td>
                      </tr>
                    ) : (
                      filteredCustomerReturns.map((r) => (
                        <tr key={r._id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-900 block">{r.productName}</span>
                            <span className="font-mono text-[10px] text-slate-400">{r.sku}</span>
                          </td>
                          <td className="py-3 px-4 text-right font-black text-slate-900">
                            {r.quantity} {r.unit}
                          </td>
                          <td className="py-3 px-4 text-right font-black text-rose-700">
                            ৳{r.totalAmount.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 font-mono font-medium text-slate-700">
                            {r.customerPhone || '—'}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-600">
                            {r.invoiceNo || '—'}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                r.condition === 'resellable'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {r.condition?.toUpperCase()} {r.restockedToInventory ? '• Restocked' : ''}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-700">
                            {r.reason}
                          </td>
                          <td className="py-3 px-4 text-slate-500 text-[11px]">
                            {new Date(r.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleDeleteReturn(r)}
                              className="text-slate-300 hover:text-rose-600 p-1 rounded"
                              title="Delete record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sub-View B: Supplier Returns (Expired Goods) */}
          {returnsSubTab === 'supplier' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <span className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">
                  Expired Products Returned to Vendors / Suppliers
                </span>
                <button
                  type="button"
                  onClick={handleOpenSupplierReturnModal}
                  className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Return Expired to Vendor</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">Expired Product</th>
                      <th className="py-3 px-4">Supplier / Vendor</th>
                      <th className="py-3 px-4 text-right">Quantity Returned</th>
                      <th className="py-3 px-4 text-right">Credit Amount (৳)</th>
                      <th className="py-3 px-4">Batch / Lot #</th>
                      <th className="py-3 px-4">Expiry Date</th>
                      <th className="py-3 px-4">Reason</th>
                      <th className="py-3 px-4">Returned Date</th>
                      <th className="py-3 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {loading ? (
                      <tr>
                        <td colSpan={9} className="py-10 text-center text-slate-400">
                          Loading expired vendor returns...
                        </td>
                      </tr>
                    ) : filteredSupplierReturns.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-10 text-center text-slate-400">
                          No expired supplier returns recorded
                        </td>
                      </tr>
                    ) : (
                      filteredSupplierReturns.map((r) => (
                        <tr key={r._id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-900 block">{r.productName}</span>
                            <span className="font-mono text-[10px] text-slate-400">{r.sku}</span>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-800">
                            {r.supplierName || 'Vendor'}
                          </td>
                          <td className="py-3 px-4 text-right font-black text-amber-700">
                            {r.quantity} {r.unit}
                          </td>
                          <td className="py-3 px-4 text-right font-black text-slate-900">
                            ৳{r.totalAmount.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-600">
                            {r.batchNo || '—'}
                          </td>
                          <td className="py-3 px-4 text-rose-600 font-semibold text-[11px]">
                            {r.expiryDate ? new Date(r.expiryDate).toLocaleDateString('en-GB') : '—'}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-700">
                            {r.reason}
                          </td>
                          <td className="py-3 px-4 text-slate-500 text-[11px]">
                            {new Date(r.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleDeleteReturn(r)}
                              className="text-slate-300 hover:text-rose-600 p-1 rounded"
                              title="Delete record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: RECORD STOCK DAMAGE / LOSS                                       */}
      {/* ========================================================================= */}
      {isDamageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                <h3 className="font-extrabold text-base text-slate-900">Record Stock Damage / Loss</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsDamageModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDamage} className="space-y-3.5 text-xs pt-4">
              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Select Damaged Product</label>
                <select
                  value={damageForm.productId}
                  onChange={(e) => setDamageForm({ ...damageForm, productId: e.target.value })}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-rose-500"
                >
                  <option value="">-- Choose Product --</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.stock} {p.unit} in stock • Cost: ৳{p.purchasePrice || 0})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Quantity Lost</label>
                <input
                  type="number"
                  min="0.001"
                  step="any"
                  required
                  value={damageForm.qtyLost}
                  onChange={(e) => setDamageForm({ ...damageForm, qtyLost: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Damage / Loss Reason</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Broken packaging, Bottle leak, Spoiled on shelf"
                  value={damageForm.reason}
                  onChange={(e) => setDamageForm({ ...damageForm, reason: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsDamageModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-sm transition-all"
                >
                  {actionLoading ? 'Saving...' : 'Deduct Damaged Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: RECORD CUSTOMER RETURN                                           */}
      {/* ========================================================================= */}
      {isCustomerReturnModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-emerald-600" />
                <h3 className="font-extrabold text-base text-slate-900">Record Customer Return</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCustomerReturnModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomerReturn} className="space-y-3 text-xs pt-4">
              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Returned Product</label>
                <select
                  value={customerReturnForm.productId}
                  onChange={(e) => {
                    const prod = products.find((p) => p._id === e.target.value);
                    setCustomerReturnForm({
                      ...customerReturnForm,
                      productId: e.target.value,
                      unitPrice: prod?.sellingPrice || 0,
                      totalAmount: Number(((customerReturnForm.quantity || 1) * (prod?.sellingPrice || 0)).toFixed(2)),
                    });
                  }}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                >
                  <option value="">-- Choose Product --</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} (Selling: ৳{p.sellingPrice})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Return Quantity</label>
                  <input
                    type="number"
                    min="0.001"
                    step="any"
                    required
                    value={customerReturnForm.quantity}
                    onChange={(e) => {
                      const q = parseFloat(e.target.value) || 0;
                      setCustomerReturnForm({
                        ...customerReturnForm,
                        quantity: q,
                        totalAmount: Number((q * customerReturnForm.unitPrice).toFixed(2)),
                      });
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Refund Amount (৳)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={customerReturnForm.totalAmount}
                    onChange={(e) => setCustomerReturnForm({ ...customerReturnForm, totalAmount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-rose-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Customer Mobile</label>
                  <input
                    type="tel"
                    placeholder="e.g. 017xxxxxxxx"
                    value={customerReturnForm.customerPhone}
                    onChange={(e) => setCustomerReturnForm({ ...customerReturnForm, customerPhone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Invoice # (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. INV-202611..."
                    value={customerReturnForm.invoiceNo}
                    onChange={(e) => setCustomerReturnForm({ ...customerReturnForm, invoiceNo: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Condition</label>
                <select
                  value={customerReturnForm.condition}
                  onChange={(e) => {
                    const c = e.target.value as any;
                    setCustomerReturnForm({
                      ...customerReturnForm,
                      condition: c,
                      restockToInventory: c === 'resellable',
                    });
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                >
                  <option value="resellable">Resellable (Good condition, restore to stock)</option>
                  <option value="damaged">Damaged / Broken packaging (Do not restock)</option>
                  <option value="expired">Expired (Do not restock)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Return Reason</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Wrong size, change of mind, product defective"
                  value={customerReturnForm.reason}
                  onChange={(e) => setCustomerReturnForm({ ...customerReturnForm, reason: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCustomerReturnModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-sm"
                >
                  {actionLoading ? 'Saving...' : 'Save Customer Return'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: RECORD EXPIRED SUPPLIER RETURN                                   */}
      {/* ========================================================================= */}
      {isSupplierReturnModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-amber-600" />
                <h3 className="font-extrabold text-base text-slate-900">Return Expired Goods to Vendor</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSupplierReturnModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSupplierReturn} className="space-y-3 text-xs pt-4">
              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Expired Product</label>
                <select
                  value={supplierReturnForm.productId}
                  onChange={(e) => {
                    const prod = products.find((p) => p._id === e.target.value);
                    setSupplierReturnForm({
                      ...supplierReturnForm,
                      productId: e.target.value,
                      unitPrice: prod?.purchasePrice || 0,
                      totalAmount: Number(((supplierReturnForm.quantity || 1) * (prod?.purchasePrice || 0)).toFixed(2)),
                      batchNo: prod?.batchNo || '',
                      expiryDate: prod?.expDate ? new Date(prod.expDate).toISOString().slice(0, 10) : '',
                    });
                  }}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                >
                  <option value="">-- Choose Product --</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.stock} {p.unit} in stock • Cost: ৳{p.purchasePrice || 0})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Supplier / Vendor</label>
                <select
                  value={supplierReturnForm.supplierId}
                  onChange={(e) => setSupplierReturnForm({ ...supplierReturnForm, supplierId: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                >
                  <option value="">-- Select Vendor --</option>
                  {suppliers.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.phone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Expired Qty</label>
                  <input
                    type="number"
                    min="0.001"
                    step="any"
                    required
                    value={supplierReturnForm.quantity}
                    onChange={(e) => {
                      const q = parseFloat(e.target.value) || 0;
                      setSupplierReturnForm({
                        ...supplierReturnForm,
                        quantity: q,
                        totalAmount: Number((q * supplierReturnForm.unitPrice).toFixed(2)),
                      });
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Vendor Credit / Refund (৳)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={supplierReturnForm.totalAmount}
                    onChange={(e) => setSupplierReturnForm({ ...supplierReturnForm, totalAmount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-amber-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Batch / Lot #</label>
                  <input
                    type="text"
                    placeholder="e.g. LOT-202611"
                    value={supplierReturnForm.batchNo}
                    onChange={(e) => setSupplierReturnForm({ ...supplierReturnForm, batchNo: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={supplierReturnForm.expiryDate}
                    onChange={(e) => setSupplierReturnForm({ ...supplierReturnForm, expiryDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Return Reason / Notes</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Expired on shelf, sent back for vendor credit"
                  value={supplierReturnForm.reason}
                  onChange={(e) => setSupplierReturnForm({ ...supplierReturnForm, reason: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSupplierReturnModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-sm"
                >
                  {actionLoading ? 'Saving...' : 'Deduct & Return to Vendor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

