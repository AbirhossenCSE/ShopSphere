import React, { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  SupplierDto,
  PurchaseOrderDto,
  PurchaseOrderStatus,
  ProductDto,
} from '@shopsphere/shared';
import {
  Truck,
  Building2,
  Package,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Eye,
  Trash2,
  Edit2,
  ArrowRight,
  Boxes,
  Phone,
  MapPin,
  FileText,
  DollarSign,
  ChevronRight,
  X,
  Check,
  RefreshCw,
  ShoppingBag,
  LayoutGrid,
  List,
} from 'lucide-react';

interface PoItemRow {
  productId: string;
  productName: string;
  sku?: string;
  unit: string;
  currentStock: number;
  qtyOrdered: number;
  unitCost: number;
}

interface ReceiveItemRow {
  productId: string;
  productName: string;
  sku?: string;
  unit: string;
  qtyOrdered: number;
  qtyReceived: number;
  remainingQty: number;
  receiveNow: number;
  newUnitCost: number;
}

export const SuppliersPage: React.FC = () => {
  const { toast, confirm } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'orders';

  // Core Data States
  const [suppliers, setSuppliers] = useState<SupplierDto[]>([]);
  const [suppliersLoading, setSuppliersLoading] = useState<boolean>(true);
  const [supplierSearch, setSupplierSearch] = useState<string>('');
  const [supplierViewMode, setSupplierViewMode] = useState<'grid' | 'table'>('grid');

  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderDto[]>([]);
  const [poLoading, setPoLoading] = useState<boolean>(true);
  const [poSearch, setPoSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [supplierFilter, setSupplierFilter] = useState<string>('all');
  const [poPagination, setPoPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });

  // Products list for PO Item selector
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [productsLoading, setProductsLoading] = useState<boolean>(false);

  // Modals
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState<boolean>(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierDto | null>(null);
  const [supplierForm, setSupplierForm] = useState({
    name: '',
    phone: '',
    address: '',
    notes: '',
  });

  const [isPoModalOpen, setIsPoModalOpen] = useState<boolean>(false);
  const [poForm, setPoForm] = useState<{
    supplierId: string;
    status: 'draft' | 'ordered';
    notes: string;
    items: PoItemRow[];
  }>({
    supplierId: '',
    status: 'ordered',
    notes: '',
    items: [],
  });

  const [isReceiveModalOpen, setIsReceiveModalOpen] = useState<boolean>(false);
  const [receivingOrder, setReceivingOrder] = useState<PurchaseOrderDto | null>(null);
  const [receiveRows, setReceiveRows] = useState<ReceiveItemRow[]>([]);

  const [viewingOrder, setViewingOrder] = useState<PurchaseOrderDto | null>(null);

  // Status & Feedback States
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Tab change handler
  const handleTabChange = (tab: 'orders' | 'suppliers') => {
    setSearchParams({ tab });
  };

  // Fetch Suppliers
  const fetchSuppliers = async () => {
    try {
      setSuppliersLoading(true);
      const res = await api.get<{ success: boolean; data: SupplierDto[] }>('/suppliers');
      setSuppliers(res.data.data);
    } catch (err: any) {
      console.error('Failed to load suppliers', err);
    } finally {
      setSuppliersLoading(false);
    }
  };

  // Fetch Products Catalog for PO creation
  const fetchProducts = async () => {
    try {
      setProductsLoading(true);
      const res = await api.get('/products', { params: { limit: 200 } });
      setProducts(res.data.data.items || []);
    } catch (err: any) {
      console.error('Failed to load products for PO', err);
    } finally {
      setProductsLoading(false);
    }
  };

  // Fetch Purchase Orders
  const fetchPurchaseOrders = async (pageNum: number = 1) => {
    try {
      setPoLoading(true);
      const params: any = { page: pageNum, limit: poPagination.limit };
      if (statusFilter && statusFilter !== 'all') params.status = statusFilter;
      if (supplierFilter && supplierFilter !== 'all') params.supplier = supplierFilter;
      if (poSearch.trim()) params.q = poSearch.trim();

      const res = await api.get('/purchase-orders', { params });
      setPurchaseOrders(res.data.data.items || []);
      setPoPagination(res.data.data.pagination);
    } catch (err: any) {
      console.error('Failed to load purchase orders', err);
    } finally {
      setPoLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchSuppliers();
    fetchProducts();
  }, []);

  // Sync purchase orders when filter or page changes
  useEffect(() => {
    fetchPurchaseOrders(poPagination.page);
  }, [statusFilter, supplierFilter, poPagination.page]);

  // Handle URL 1-Click Restock action from Low Stock Alert
  useEffect(() => {
    const action = searchParams.get('action');
    const productId = searchParams.get('productId');

    if (action === 'create' && productId && products.length > 0) {
      const targetProd = products.find((p) => p._id === productId);
      if (targetProd) {
        setPoForm({
          supplierId: suppliers[0]?._id || '',
          status: 'ordered',
          notes: `Restock for low stock product: ${targetProd.name}`,
          items: [
            {
              productId: targetProd._id,
              productName: targetProd.name,
              sku: targetProd.sku,
              unit: targetProd.unit,
              currentStock: targetProd.stock,
              qtyOrdered: Math.max(10, (targetProd.minStock || 5) * 2),
              unitCost: targetProd.purchasePrice || 0,
            },
          ],
        });
        setIsPoModalOpen(true);
      }
    }
  }, [searchParams, products, suppliers]);

  // Filtered suppliers list
  const filteredSuppliers = useMemo(() => {
    if (!supplierSearch.trim()) return suppliers;
    const q = supplierSearch.toLowerCase();
    return suppliers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        (s.address && s.address.toLowerCase().includes(q))
    );
  }, [suppliers, supplierSearch]);

  // Statistics for PO Overview Cards
  const poStats = useMemo(() => {
    const pendingOrders = purchaseOrders.filter(
      (po) => po.status === 'ordered' || po.status === 'partially_received'
    ).length;
    const receivedOrders = purchaseOrders.filter((po) => po.status === 'received').length;
    const totalOrderValue = purchaseOrders.reduce((sum, po) => sum + (po.totalAmount || 0), 0);

    return {
      pendingOrders,
      receivedOrders,
      totalOrderValue,
      totalOrders: poPagination.total,
    };
  }, [purchaseOrders, poPagination.total]);

  // --- Supplier Modal Handlers ---
  const handleOpenAddSupplier = () => {
    setEditingSupplier(null);
    setSupplierForm({ name: '', phone: '', address: '', notes: '' });
    setFormError(null);
    setIsSupplierModalOpen(true);
  };

  const handleOpenEditSupplier = (supplier: SupplierDto) => {
    setEditingSupplier(supplier);
    setSupplierForm({
      name: supplier.name,
      phone: supplier.phone,
      address: supplier.address || '',
      notes: supplier.notes || '',
    });
    setFormError(null);
    setIsSupplierModalOpen(true);
  };

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!supplierForm.name.trim()) {
      setFormError('Supplier name is required');
      return;
    }
    if (!supplierForm.phone.trim()) {
      setFormError('Supplier phone number is required');
      return;
    }

    try {
      setActionLoading(true);
      if (editingSupplier) {
        await api.put(`/suppliers/${editingSupplier._id}`, supplierForm);
        toast.success(`Supplier "${supplierForm.name}" updated successfully`);
      } else {
        await api.post('/suppliers', supplierForm);
        toast.success(`Supplier "${supplierForm.name}" created successfully`);
      }

      setIsSupplierModalOpen(false);
      fetchSuppliers();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to save supplier';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteSupplier = async (supplier: SupplierDto) => {
    const isConfirmed = await confirm({
      title: 'Delete Supplier',
      message: `Are you sure you want to delete supplier "${supplier.name}"? This action cannot be undone.`,
      confirmText: 'Delete Supplier',
      type: 'danger',
    });
    if (!isConfirmed) return;

    try {
      setActionLoading(true);
      await api.delete(`/suppliers/${supplier._id}`);
      toast.success(`Supplier "${supplier.name}" removed successfully`);
      fetchSuppliers();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete supplier');
    } finally {
      setActionLoading(false);
    }
  };

  // --- Create Purchase Order Handlers ---
  const handleOpenCreatePo = (preselectedSupplierId?: string) => {
    if (suppliers.length === 0) {
      toast.warning('Please add at least one supplier before creating a Purchase Order.');
      handleOpenAddSupplier();
      return;
    }

    setPoForm({
      supplierId: preselectedSupplierId || suppliers[0]._id,
      status: 'ordered',
      notes: '',
      items: [
        products[0]
          ? {
              productId: products[0]._id,
              productName: products[0].name,
              sku: products[0].sku,
              unit: products[0].unit,
              currentStock: products[0].stock,
              qtyOrdered: 10,
              unitCost: products[0].purchasePrice || 0,
            }
          : {
              productId: '',
              productName: '',
              sku: '',
              unit: 'pcs',
              currentStock: 0,
              qtyOrdered: 1,
              unitCost: 0,
            },
      ],
    });
    setFormError(null);
    setIsPoModalOpen(true);
  };

  const handleAddItemToPo = () => {
    // Pick the first available product not yet in items
    const usedIds = new Set(poForm.items.map((it) => it.productId));
    const nextProd = products.find((p) => !usedIds.has(p._id)) || products[0];

    if (!nextProd) return;

    setPoForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          productId: nextProd._id,
          productName: nextProd.name,
          sku: nextProd.sku,
          unit: nextProd.unit,
          currentStock: nextProd.stock,
          qtyOrdered: 10,
          unitCost: nextProd.purchasePrice || 0,
        },
      ],
    }));
  };

  const handleRemoveItemFromPo = (index: number) => {
    setPoForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const handleItemChange = (index: number, field: keyof PoItemRow, value: any) => {
    setPoForm((prev) => {
      const updated = [...prev.items];
      if (field === 'productId') {
        const prod = products.find((p) => p._id === value);
        if (prod) {
          updated[index] = {
            productId: prod._id,
            productName: prod.name,
            sku: prod.sku,
            unit: prod.unit,
            currentStock: prod.stock,
            qtyOrdered: updated[index].qtyOrdered || 10,
            unitCost: prod.purchasePrice || 0,
          };
        }
      } else {
        updated[index] = { ...updated[index], [field]: value };
      }
      return { ...prev, items: updated };
    });
  };

  const handleSavePurchaseOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!poForm.supplierId) {
      setFormError('Please select a supplier');
      return;
    }
    if (poForm.items.length === 0) {
      setFormError('Please add at least one product item to the order');
      return;
    }

    for (const it of poForm.items) {
      if (!it.productId) {
        setFormError('Please select a valid product for all rows');
        return;
      }
      if (it.qtyOrdered <= 0) {
        setFormError(`Quantity for "${it.productName}" must be greater than 0`);
        return;
      }
      if (it.unitCost < 0) {
        setFormError(`Unit cost for "${it.productName}" cannot be negative`);
        return;
      }
    }

    try {
      setActionLoading(true);
      const payload = {
        supplierId: poForm.supplierId,
        status: poForm.status,
        notes: poForm.notes,
        items: poForm.items.map((it) => ({
          productId: it.productId,
          qtyOrdered: Number(it.qtyOrdered),
          unitCost: Number(it.unitCost),
        })),
      };

      const res = await api.post('/purchase-orders', payload);
      toast.success(res.data.message || 'Purchase order created successfully');
      setIsPoModalOpen(false);
      fetchPurchaseOrders(1);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to create purchase order';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  // --- Goods Receiving Handlers ---
  const handleOpenReceiveModal = (order: PurchaseOrderDto) => {
    setReceivingOrder(order);

    // Prepare receive rows with remaining quantities and default unit cost
    const rows: ReceiveItemRow[] = order.items
      .map((it) => {
        const prodId = typeof it.product === 'object' ? (it.product as any)._id : it.product;
        const remaining = Math.max(0, Number((it.qtyOrdered - it.qtyReceived).toFixed(3)));
        const targetProd = products.find((p) => p._id === prodId);

        return {
          productId: prodId,
          productName: it.productName,
          sku: targetProd?.sku,
          unit: targetProd?.unit || 'pcs',
          qtyOrdered: it.qtyOrdered,
          qtyReceived: it.qtyReceived,
          remainingQty: remaining,
          receiveNow: remaining, // default to remaining
          newUnitCost: it.unitCost,
        };
      })
      .filter((r) => r.remainingQty > 0);

    setReceiveRows(rows);
    setFormError(null);
    setIsReceiveModalOpen(true);
  };

  const handleReceiveRowChange = (index: number, field: 'receiveNow' | 'newUnitCost', value: number) => {
    setReceiveRows((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleSubmitReceiveGoods = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivingOrder) return;
    setFormError(null);

    const itemsToReceive = receiveRows.filter((r) => r.receiveNow > 0);
    if (itemsToReceive.length === 0) {
      setFormError('Please specify a received quantity greater than 0 for at least one item');
      return;
    }

    for (const row of itemsToReceive) {
      if (row.receiveNow > row.remainingQty) {
        setFormError(
          `Cannot receive ${row.receiveNow} units of "${row.productName}". Maximum remaining is ${row.remainingQty}.`
        );
        return;
      }
    }

    try {
      setActionLoading(true);
      const payload = {
        items: itemsToReceive.map((r) => ({
          productId: r.productId,
          qtyReceived: Number(r.receiveNow),
          newUnitCost: Number(r.newUnitCost),
        })),
      };

      const res = await api.post(`/purchase-orders/${receivingOrder._id}/receive`, payload);
      toast.success(res.data.message || 'Goods received and inventory stock updated successfully!');
      setIsReceiveModalOpen(false);
      setReceivingOrder(null);
      fetchPurchaseOrders(poPagination.page);
      fetchProducts(); // Refresh products stock and cost
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to process goods receiving';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  // --- Change Status (Ordered / Cancelled) ---
  const handleUpdateStatus = async (orderId: string, newStatus: 'ordered' | 'cancelled') => {
    const isConfirmed = await confirm({
      title: newStatus === 'cancelled' ? 'Cancel Purchase Order' : 'Dispatch Purchase Order',
      message: newStatus === 'cancelled'
        ? 'Are you sure you want to cancel this purchase order?'
        : 'Mark this purchase order as ordered and sent to supplier?',
      confirmText: newStatus === 'cancelled' ? 'Yes, Cancel Order' : 'Mark as Ordered',
      type: newStatus === 'cancelled' ? 'danger' : 'info',
    });
    if (!isConfirmed) return;

    try {
      setActionLoading(true);
      const res = await api.patch(`/purchase-orders/${orderId}/status`, { status: newStatus });
      toast.success(res.data.message || `Purchase order marked as ${newStatus}`);
      fetchPurchaseOrders(poPagination.page);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update order status');
    } finally {
      setActionLoading(false);
    }
  };

  // Status Badge Renderer
  const renderStatusBadge = (status: PurchaseOrderStatus) => {
    switch (status) {
      case 'received':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" /> Fulfilled
          </span>
        );
      case 'partially_received':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
            <Clock className="w-3.5 h-3.5" /> Partially Received
          </span>
        );
      case 'ordered':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
            <Truck className="w-3.5 h-3.5" /> Ordered / In Transit
          </span>
        );
      case 'draft':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
            <FileText className="w-3.5 h-3.5" /> Draft
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
            <XCircle className="w-3.5 h-3.5" /> Cancelled
          </span>
        );
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
      {/* Dynamic Page Header based on Active Sidebar Sub-menu */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold shadow-sm">
              {currentTab === 'suppliers' ? (
                <Building2 className="w-6 h-6" />
              ) : (
                <Truck className="w-6 h-6" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                {currentTab === 'suppliers'
                  ? 'Suppliers Directory'
                  : 'Purchase Orders (Restock)'}
              </h1>
              <p className="text-sm text-slate-500 font-medium">
                {currentTab === 'suppliers'
                  ? 'Manage registered vendor profiles, contact details, and warehouse addresses'
                  : 'Vendor restock orders, in-transit deliveries, and goods receiving with automatic ledger updates'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {currentTab === 'suppliers' ? (
            <>
              <button
                type="button"
                onClick={() => handleOpenCreatePo()}
                className="flex items-center gap-2 bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 font-bold px-4 py-2.5 rounded-xl text-sm shadow-sm transition-all"
              >
                <Plus className="w-4 h-4 text-slate-500" />
                <span>Create PO</span>
              </button>
              <button
                type="button"
                onClick={handleOpenAddSupplier}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm shadow-md shadow-emerald-600/20 transition-all"
              >
                <Building2 className="w-4 h-4" />
                <span>+ Add Supplier</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleOpenAddSupplier}
                className="flex items-center gap-2 bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 font-bold px-4 py-2.5 rounded-xl text-sm shadow-sm transition-all"
              >
                <Building2 className="w-4 h-4 text-slate-500" />
                <span>+ Add Supplier</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenCreatePo()}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm shadow-md shadow-emerald-600/20 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Create Purchase Order</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: PURCHASE ORDERS (RESTOCK ORDERS)                                  */}
      {/* ========================================================================= */}
      {currentTab === 'orders' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Summary Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Total Orders
                </p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">
                  {poStats.totalOrders}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                  Pending Goods
                </p>
                <h3 className="text-2xl font-black text-amber-700 mt-1">
                  {poStats.pendingOrders}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Truck className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                  Fulfilled Orders
                </p>
                <h3 className="text-2xl font-black text-emerald-700 mt-1">
                  {poStats.receivedOrders}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                  Total Spend (৳)
                </p>
                <h3 className="text-2xl font-black text-indigo-700 mt-1">
                  ৳{poStats.totalOrderValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by PO Number (e.g. PO-202611...)"
                value={poSearch}
                onChange={(e) => setPoSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchPurchaseOrders(1)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
              />
            </div>

            {/* Filter Controls */}
            <div className="flex items-center gap-2.5 flex-wrap">
              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPoPagination((p) => ({ ...p, page: 1 }));
                }}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="all">All Statuses</option>
                <option value="ordered">Ordered (In Transit)</option>
                <option value="partially_received">Partially Received</option>
                <option value="received">Fulfilled</option>
                <option value="draft">Draft</option>
                <option value="cancelled">Cancelled</option>
              </select>

              {/* Supplier Filter */}
              <select
                value={supplierFilter}
                onChange={(e) => {
                  setSupplierFilter(e.target.value);
                  setPoPagination((p) => ({ ...p, page: 1 }));
                }}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 max-w-[200px] truncate"
              >
                <option value="all">All Suppliers</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => fetchPurchaseOrders(1)}
                className="p-2 text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors"
                title="Refresh Orders"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Purchase Orders Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {poLoading ? (
              <div className="p-16 text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-emerald-500 border-t-transparent"></div>
                <p className="mt-3 text-sm font-bold text-slate-500">Loading purchase orders...</p>
              </div>
            ) : purchaseOrders.length === 0 ? (
              <div className="p-16 text-center max-w-md mx-auto">
                <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Package className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-slate-800">No purchase orders found</h3>
                <p className="text-xs text-slate-500 mt-1 mb-6">
                  {statusFilter !== 'all' || poSearch
                    ? 'No purchase orders match your filter criteria.'
                    : 'Create your first restock purchase order to replenish store inventory.'}
                </p>
                <button
                  type="button"
                  onClick={() => handleOpenCreatePo()}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm shadow-sm inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Purchase Order</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50/75 border-b border-slate-200 text-xs uppercase font-extrabold text-slate-500">
                    <tr>
                      <th className="px-6 py-4">PO Number & Date</th>
                      <th className="px-6 py-4">Supplier</th>
                      <th className="px-6 py-4">Items Ordered</th>
                      <th className="px-6 py-4">Total Cost</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {purchaseOrders.map((order) => {
                      const supplierName =
                        typeof order.supplier === 'object'
                          ? (order.supplier as any).name
                          : 'Vendor';
                      const supplierPhone =
                        typeof order.supplier === 'object'
                          ? (order.supplier as any).phone
                          : '';

                      const totalOrderedQty = order.items.reduce(
                        (sum, it) => sum + it.qtyOrdered,
                        0
                      );
                      const totalReceivedQty = order.items.reduce(
                        (sum, it) => sum + (it.qtyReceived || 0),
                        0
                      );
                      const receiveProgress =
                        totalOrderedQty > 0
                          ? Math.round((totalReceivedQty / totalOrderedQty) * 100)
                          : 0;

                      return (
                        <tr key={order._id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-mono font-bold text-slate-900 text-sm">
                              {order.poNumber}
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5">
                              {new Date(order.createdAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <div className="font-bold text-slate-900">{supplierName}</div>
                            {supplierPhone && (
                              <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                                <Phone className="w-3 h-3 text-slate-400" />
                                <span>{supplierPhone}</span>
                              </div>
                            )}
                          </td>

                          <td className="px-6 py-4">
                            <div className="text-xs font-semibold text-slate-800">
                              {order.items.length} product{order.items.length > 1 ? 's' : ''} (
                              {totalReceivedQty}/{totalOrderedQty} units received)
                            </div>
                            {/* Progress bar */}
                            <div className="w-36 bg-slate-100 rounded-full h-1.5 mt-1.5 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  receiveProgress === 100 ? 'bg-emerald-500' : 'bg-amber-500'
                                }`}
                                style={{ width: `${Math.min(100, receiveProgress)}%` }}
                              />
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <span className="font-extrabold text-slate-900 text-sm">
                              ৳{order.totalAmount.toFixed(2)}
                            </span>
                          </td>

                          <td className="px-6 py-4">{renderStatusBadge(order.status)}</td>

                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Receive Goods Button (Primary action for pending orders) */}
                              {(order.status === 'ordered' ||
                                order.status === 'partially_received') && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenReceiveModal(order)}
                                  className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs shadow-sm transition-all"
                                  title="Receive Goods"
                                >
                                  <Truck className="w-3.5 h-3.5" />
                                  <span>Receive</span>
                                </button>
                              )}

                              {/* Mark Ordered for Draft */}
                              {order.status === 'draft' && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(order._id, 'ordered')}
                                  className="inline-flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white font-bold px-2.5 py-1.5 rounded-lg text-xs transition-colors"
                                  title="Confirm and send order"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Order</span>
                                </button>
                              )}

                              {/* View Details Modal */}
                              <button
                                type="button"
                                onClick={() => setViewingOrder(order)}
                                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                                title="View Order Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>

                              {/* Cancel Order */}
                              {(order.status === 'draft' || order.status === 'ordered') && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(order._id, 'cancelled')}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                  title="Cancel Order"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Controls */}
            {poPagination.totalPages > 1 && (
              <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Showing page {poPagination.page} of {poPagination.totalPages} (
                  {poPagination.total} total orders)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={poPagination.page <= 1}
                    onClick={() =>
                      setPoPagination((p) => ({ ...p, page: Math.max(1, p.page - 1) }))
                    }
                    className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 font-bold"
                  >
                    Previous
                  </button>
                  <button
                    disabled={poPagination.page >= poPagination.totalPages}
                    onClick={() =>
                      setPoPagination((p) => ({
                        ...p,
                        page: Math.min(p.totalPages, p.page + 1),
                      }))
                    }
                    className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 font-bold"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: SUPPLIERS DIRECTORY                                               */}
      {/* ========================================================================= */}
      {currentTab === 'suppliers' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Summary Stat Cards (Matching Purchase Orders Tab) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Registered Vendors
                </p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">
                  {suppliers.length}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                <Building2 className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                  Pending Restocks
                </p>
                <h3 className="text-2xl font-black text-amber-700 mt-1">
                  {poStats.pendingOrders}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Truck className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                  Fulfilled Orders
                </p>
                <h3 className="text-2xl font-black text-emerald-700 mt-1">
                  {poStats.receivedOrders}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                  Total Spend (৳)
                </p>
                <h3 className="text-2xl font-black text-indigo-700 mt-1">
                  ৳{poStats.totalOrderValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Supplier Search Bar & View Mode Switcher */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search suppliers by company name, phone, or warehouse location..."
                value={supplierSearch}
                onChange={(e) => setSupplierSearch(e.target.value)}
                className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all placeholder:text-slate-400 text-slate-800"
              />
              {supplierSearch && (
                <button
                  type="button"
                  onClick={() => setSupplierSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 justify-between sm:justify-end">
              <span className="text-xs font-bold text-slate-500 px-1">
                {filteredSuppliers.length} supplier{filteredSuppliers.length !== 1 ? 's' : ''} listed
              </span>

              {/* View Switcher: Grid vs Table */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setSupplierViewMode('grid')}
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                    supplierViewMode === 'grid'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Grid Cards View"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSupplierViewMode('table')}
                  className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                    supplierViewMode === 'table'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Compact Table View"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Suppliers Content */}
          {suppliersLoading ? (
            <div className="p-16 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-emerald-500 border-t-transparent"></div>
              <p className="mt-3 text-sm font-bold text-slate-500">Loading suppliers directory...</p>
            </div>
          ) : filteredSuppliers.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center max-w-md mx-auto">
              <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Building2 className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-800">No suppliers found</h3>
              <p className="text-xs text-slate-500 mt-1 mb-6">
                {supplierSearch
                  ? 'No vendor matched your search keywords. Try searching by another keyword.'
                  : 'Add suppliers so you can issue purchase orders and track shipments.'}
              </p>
              {supplierSearch ? (
                <button
                  type="button"
                  onClick={() => setSupplierSearch('')}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Clear Search Filter</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenAddSupplier}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm shadow-sm inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Supplier</span>
                </button>
              )}
            </div>
          ) : supplierViewMode === 'grid' ? (
            /* ==================== 1. GRID CARDS VIEW ==================== */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredSuppliers.map((supplier) => (
                <div
                  key={supplier._id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between group"
                >
                  <div className="space-y-3.5">
                    {/* Header: Avatar, Name, Status & Actions */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-black text-sm shadow-xs flex-shrink-0">
                          {supplier.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-extrabold text-slate-900 text-base leading-tight truncate group-hover:text-emerald-700 transition-colors">
                            {supplier.name}
                          </h3>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              Active Partner
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEditSupplier(supplier)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Edit Supplier"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSupplier(supplier)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete Supplier"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Phone Pill */}
                    <div>
                      <a
                        href={`tel:${supplier.phone}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-700 bg-slate-50 hover:bg-slate-100 border border-slate-200/70 px-2.5 py-1 rounded-xl transition-colors"
                        title="Click to Call"
                      >
                        <Phone className="w-3 h-3 text-emerald-600" />
                        <span>{supplier.phone}</span>
                      </a>
                    </div>

                    {/* Warehouse Address */}
                    {supplier.address && (
                      <div className="flex items-start gap-2 text-xs text-slate-600 bg-slate-50/80 border border-slate-100 p-2.5 rounded-xl">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                        <span className="line-clamp-2 leading-relaxed">{supplier.address}</span>
                      </div>
                    )}

                    {/* Notes / Product Specialty */}
                    {supplier.notes && (
                      <p className="text-xs text-slate-500 italic line-clamp-2 pl-0.5">
                        "{supplier.notes}"
                      </p>
                    )}
                  </div>

                  {/* Card Footer: Date Added & 1-Click Create PO */}
                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 font-medium">
                      Added{' '}
                      {new Date(supplier.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenCreatePo(supplier._id)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-white bg-emerald-50 hover:bg-emerald-600 border border-emerald-200 hover:border-emerald-600 px-3.5 py-1.5 rounded-xl transition-all shadow-2xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Create PO</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* ==================== 2. TABLE / LIST VIEW ==================== */
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-4">SUPPLIER / VENDOR</th>
                      <th className="px-6 py-4">CONTACT NUMBER</th>
                      <th className="px-6 py-4">WAREHOUSE ADDRESS</th>
                      <th className="px-6 py-4">DISTRIBUTION NOTES</th>
                      <th className="px-6 py-4 text-right">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredSuppliers.map((supplier) => (
                      <tr key={supplier._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                              {supplier.name.charAt(0)}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 text-sm">{supplier.name}</div>
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60 mt-0.5">
                                Active Partner
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <a
                            href={`tel:${supplier.phone}`}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-700"
                          >
                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{supplier.phone}</span>
                          </a>
                        </td>
                        <td className="px-6 py-4 max-w-xs text-slate-600">
                          {supplier.address || '—'}
                        </td>
                        <td className="px-6 py-4 max-w-sm text-slate-500 italic">
                          {supplier.notes || '—'}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenCreatePo(supplier._id)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg transition-colors"
                              title="Create Purchase Order"
                            >
                              <Plus className="w-3 h-3" />
                              <span>PO</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEditSupplier(supplier)}
                              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Edit Supplier"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSupplier(supplier)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Delete Supplier"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: ADD / EDIT SUPPLIER MODAL                                       */}
      {/* ========================================================================= */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
                  <Building2 className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {editingSupplier ? 'Edit Supplier' : 'Add New Supplier'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSupplierModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveSupplier} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Supplier Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pran-RFL Foods Ltd"
                  value={supplierForm.name}
                  onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Phone Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 01711223344"
                  value={supplierForm.phone}
                  onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Address / Warehouse Location
                </label>
                <input
                  type="text"
                  placeholder="e.g. Tejgaon Industrial Area, Dhaka"
                  value={supplierForm.address}
                  onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Notes / Terms (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Delivers every Monday, Net 15 days"
                  value={supplierForm.notes}
                  onChange={(e) => setSupplierForm({ ...supplierForm, notes: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsSupplierModalOpen(false)}
                  className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 disabled:opacity-50"
                >
                  {actionLoading ? 'Saving...' : editingSupplier ? 'Update Supplier' : 'Add Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: CREATE PURCHASE ORDER (1-CLICK RESTOCK) MODAL                   */}
      {/* ========================================================================= */}
      {isPoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-slate-100 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <Boxes className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    Create Restock Purchase Order
                  </h3>
                  <p className="text-xs text-slate-400">
                    Issue an order to vendor for stock replenishment
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPoModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSavePurchaseOrder} className="mt-5 space-y-5">
              {/* Top Controls: Supplier & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Select Supplier <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={poForm.supplierId}
                    onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  >
                    <option value="" disabled>
                      Choose a supplier...
                    </option>
                    {suppliers.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name} ({s.phone})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Initial Order Status
                  </label>
                  <select
                    value={poForm.status}
                    onChange={(e) =>
                      setPoForm({ ...poForm, status: e.target.value as 'draft' | 'ordered' })
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="ordered">Ordered / In Transit (Sent to Vendor)</option>
                    <option value="draft">Draft (Planning stage)</option>
                  </select>
                </div>
              </div>

              {/* Order Items Section */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                    Order Items ({poForm.items.length})
                  </label>
                  <button
                    type="button"
                    onClick={handleAddItemToPo}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {poForm.items.map((item, index) => {
                    const itemSubtotal = item.qtyOrdered * item.unitCost;

                    return (
                      <div
                        key={index}
                        className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col md:flex-row items-start md:items-center gap-3"
                      >
                        {/* Product Selector */}
                        <div className="flex-1 min-w-[200px] w-full">
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                            Product
                          </label>
                          <select
                            required
                            value={item.productId}
                            onChange={(e) => handleItemChange(index, 'productId', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none"
                          >
                            {products.map((p) => (
                              <option key={p._id} value={p._id}>
                                {p.name} (Stock: {p.stock} {p.unit})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Order Quantity */}
                        <div className="w-full md:w-28">
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                            Qty ({item.unit})
                          </label>
                          <input
                            type="number"
                            min="0.01"
                            step="any"
                            required
                            value={item.qtyOrdered}
                            onChange={(e) =>
                              handleItemChange(index, 'qtyOrdered', parseFloat(e.target.value) || 0)
                            }
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none"
                          />
                        </div>

                        {/* Unit Purchase Cost (৳) */}
                        <div className="w-full md:w-28">
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                            Unit Cost (৳)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            required
                            value={item.unitCost}
                            onChange={(e) =>
                              handleItemChange(index, 'unitCost', parseFloat(e.target.value) || 0)
                            }
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none"
                          />
                        </div>

                        {/* Line Subtotal */}
                        <div className="w-full md:w-28 text-right">
                          <span className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                            Subtotal
                          </span>
                          <span className="text-xs font-extrabold text-slate-900 block py-2">
                            ৳{itemSubtotal.toFixed(2)}
                          </span>
                        </div>

                        {/* Remove Row Button */}
                        {poForm.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItemFromPo(index)}
                            className="text-slate-400 hover:text-rose-600 p-2 mt-4 md:mt-0 rounded-lg hover:bg-rose-50 transition-colors"
                            title="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Order Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Order Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Urgent weekend replenishment, dispatch via SA Paribahan"
                  value={poForm.notes}
                  onChange={(e) => setPoForm({ ...poForm, notes: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              {/* Total Order Summary Box */}
              <div className="p-4 bg-emerald-50/70 border border-emerald-100 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-emerald-800">
                    Grand Total ({poForm.items.length} item{poForm.items.length > 1 ? 's' : ''})
                  </span>
                  <p className="text-[11px] text-emerald-600">
                    Calculated estimated vendor invoice amount
                  </p>
                </div>
                <div className="text-xl font-black text-emerald-800">
                  ৳
                  {poForm.items
                    .reduce((sum, it) => sum + it.qtyOrdered * it.unitCost, 0)
                    .toFixed(2)}
                </div>
              </div>

              {/* Form Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsPoModalOpen(false)}
                  className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 disabled:opacity-50"
                >
                  {actionLoading ? 'Creating Order...' : 'Confirm & Create PO'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: GOODS RECEIVING MODAL (ATOMIC STOCK INCREMENT)                  */}
      {/* ========================================================================= */}
      {isReceiveModalOpen && receivingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-slate-100 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    Receive Goods — {receivingOrder.poNumber}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Verify incoming delivery quantities to immediately increment inventory stock
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsReceiveModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitReceiveGoods} className="mt-5 space-y-5">
              {/* Items Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-extrabold text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Ordered</th>
                      <th className="px-4 py-3">Received So Far</th>
                      <th className="px-4 py-3">Qty to Receive Now</th>
                      <th className="px-4 py-3">Actual Unit Cost (৳)</th>
                      <th className="px-4 py-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {receiveRows.map((row, index) => (
                      <tr key={row.productId} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{row.productName}</div>
                          {row.sku && <div className="text-[10px] text-slate-400">{row.sku}</div>}
                        </td>

                        <td className="px-4 py-3 font-semibold text-slate-700">
                          {row.qtyOrdered} {row.unit}
                        </td>

                        <td className="px-4 py-3 font-semibold text-slate-500">
                          {row.qtyReceived} {row.unit}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="0"
                              max={row.remainingQty}
                              step="any"
                              value={row.receiveNow}
                              onChange={(e) =>
                                handleReceiveRowChange(
                                  index,
                                  'receiveNow',
                                  parseFloat(e.target.value) || 0
                                )
                              }
                              className="w-20 px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                            />
                            <span className="text-[11px] text-slate-400">/ {row.remainingQty}</span>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={row.newUnitCost}
                            onChange={(e) =>
                              handleReceiveRowChange(
                                index,
                                'newUnitCost',
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className="w-24 px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                            title="Modifying unit cost will update the product purchase price in database"
                          />
                        </td>

                        <td className="px-4 py-3 text-right font-extrabold text-slate-900">
                          ৳{(row.receiveNow * row.newUnitCost).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Informational Banner */}
              <div className="p-3.5 bg-blue-50 border border-blue-100 rounded-2xl flex items-start gap-2.5 text-xs text-blue-900">
                <Package className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                <p>
                  Confirming goods receipt will <strong>atomically increment product inventory</strong> in
                  real-time, record an immutable audit entry in the <strong>Stock Movement Ledger</strong>, and
                  automatically update the Purchase Order status.
                </p>
              </div>

              {/* Delivery Subtotal & Actions */}
              <div className="flex items-center justify-between pt-2">
                <div>
                  <span className="text-xs text-slate-400 block">Total Delivery Received Value</span>
                  <span className="text-lg font-black text-slate-900">
                    ৳
                    {receiveRows
                      .reduce((sum, r) => sum + r.receiveNow * r.newUnitCost, 0)
                      .toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsReceiveModalOpen(false)}
                    className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 disabled:opacity-50 flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{actionLoading ? 'Updating Stock...' : 'Confirm Receipt & Update Stock'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: VIEW PURCHASE ORDER DETAILS                                     */}
      {/* ========================================================================= */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-100 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black text-slate-900">{viewingOrder.poNumber}</h3>
                    {renderStatusBadge(viewingOrder.status)}
                  </div>
                  <p className="text-xs text-slate-400">
                    Created on {new Date(viewingOrder.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingOrder(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {/* Vendor & Status Summary */}
              <div className="p-4 bg-slate-50 rounded-2xl grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="font-bold text-slate-400 uppercase text-[10px] block mb-1">
                    Supplier
                  </span>
                  <div className="font-extrabold text-slate-800 text-sm">
                    {typeof viewingOrder.supplier === 'object'
                      ? (viewingOrder.supplier as any).name
                      : 'Vendor'}
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    {typeof viewingOrder.supplier === 'object'
                      ? (viewingOrder.supplier as any).phone
                      : ''}
                  </div>
                </div>

                <div>
                  <span className="font-bold text-slate-400 uppercase text-[10px] block mb-1">
                    Order Value
                  </span>
                  <div className="font-black text-slate-900 text-base">
                    ৳{viewingOrder.totalAmount.toFixed(2)}
                  </div>
                  {viewingOrder.notes && (
                    <div className="text-slate-500 mt-0.5 italic">"{viewingOrder.notes}"</div>
                  )}
                </div>
              </div>

              {/* Items Breakdown */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50/75 border-b border-slate-200 font-bold text-xs text-slate-700">
                  Ordered Products ({viewingOrder.items.length})
                </div>
                <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {viewingOrder.items.map((it, idx) => (
                    <div key={idx} className="p-3.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{it.productName}</div>
                        <div className="text-slate-400 text-[11px] mt-0.5">
                          Received: {it.qtyReceived || 0} of {it.qtyOrdered} ordered
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-black text-slate-900">৳{it.totalCost.toFixed(2)}</div>
                        <div className="text-slate-400 text-[11px] mt-0.5">
                          ৳{it.unitCost} / unit
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons inside Details Modal */}
              <div className="pt-2 flex items-center justify-between">
                <div>
                  {(viewingOrder.status === 'ordered' ||
                    viewingOrder.status === 'partially_received') && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = viewingOrder;
                        setViewingOrder(null);
                        handleOpenReceiveModal(target);
                      }}
                      className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-sm"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Receive Goods Now</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setViewingOrder(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 rounded-xl text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuppliersPage;

