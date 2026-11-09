import React, { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  SupplierDto,
  PurchaseOrderDto,
  PurchaseOrderStatus,
  ProductDto,
  RestockRequestDto,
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
  Boxes,
  Phone,
  Mail,
  User,
  MapPin,
  FileText,
  DollarSign,
  X,
  Check,
  RefreshCw,
  ShoppingBag,
  LayoutGrid,
  List,
  Sparkles,
  CreditCard,
  Briefcase,
  Layers,
  Calendar,
  Hash,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
  TrendingUp,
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
  batchNo?: string;
  mfgDate?: string;
  expDate?: string;
}

export const SuppliersPage: React.FC = () => {
  const { toast, confirm } = useToast();
  const [searchParams] = useSearchParams();
  const currentTab = (searchParams.get('tab') as 'orders' | 'suppliers') || 'orders';

  // ---------------------------------------------------------------------------
  // 1. Core Data States: Suppliers
  // ---------------------------------------------------------------------------
  const [suppliers, setSuppliers] = useState<SupplierDto[]>([]);
  const [suppliersLoading, setSuppliersLoading] = useState<boolean>(true);
  const [supplierSearch, setSupplierSearch] = useState<string>('');
  const [supplierStatusFilter, setSupplierStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [supplierSortBy, setSupplierSortBy] = useState<'name' | 'spend_desc' | 'orders_desc' | 'newest'>('name');
  const [supplierViewMode, setSupplierViewMode] = useState<'grid' | 'table'>('grid');

  // Supplier Add/Edit Modal Form
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState<boolean>(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierDto | null>(null);
  const [supplierFormTab, setSupplierFormTab] = useState<'basics' | 'contact' | 'warehouse' | 'terms'>('basics');
  const [supplierForm, setSupplierForm] = useState({
    name: '',
    phone: '',
    altPhone: '',
    contactPerson: '',
    contactDesignation: '',
    email: '',
    address: '',
    city: '',
    tradeLicense: '',
    suppliedBrands: '',
    paymentTerms: '',
    bankInfo: '',
    status: 'active' as 'active' | 'inactive',
    notes: '',
  });

  // Supplier Profile / Details Modal
  const [viewingSupplier, setViewingSupplier] = useState<(SupplierDto & { recentOrders?: PurchaseOrderDto[] }) | null>(null);
  const [supplierProfileLoading, setSupplierProfileLoading] = useState<boolean>(false);

  // ---------------------------------------------------------------------------
  // 2. Core Data States: Purchase Orders (Restock Orders)
  // ---------------------------------------------------------------------------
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

  // Restock Demands for PO 1-Click Import
  const [restockRequests, setRestockRequests] = useState<RestockRequestDto[]>([]);

  // ---------------------------------------------------------------------------
  // 3. Modals State: Create PO & Receive Goods
  // ---------------------------------------------------------------------------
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

  // Inline Supplier Quick-Add inside Create PO Modal
  const [isInlineSupplierOpen, setIsInlineSupplierOpen] = useState<boolean>(false);
  const [inlineSupplierForm, setInlineSupplierForm] = useState({
    name: '',
    phone: '',
    contactPerson: '',
    email: '',
    address: '',
    city: '',
    notes: '',
  });
  const [inlineSupplierLoading, setInlineSupplierLoading] = useState<boolean>(false);

  // Import from Restock Requests panel in Create PO
  const [isImportPanelOpen, setIsImportPanelOpen] = useState<boolean>(false);

  // Goods Receiving Modal
  const [isReceiveModalOpen, setIsReceiveModalOpen] = useState<boolean>(false);
  const [receivingOrder, setReceivingOrder] = useState<PurchaseOrderDto | null>(null);
  const [receiveRows, setReceiveRows] = useState<ReceiveItemRow[]>([]);

  // View PO Details Modal
  const [viewingOrder, setViewingOrder] = useState<PurchaseOrderDto | null>(null);

  // Action Loading & Error
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // ---------------------------------------------------------------------------
  // Fetch Functions
  // ---------------------------------------------------------------------------
  const fetchSuppliers = async () => {
    try {
      setSuppliersLoading(true);
      const res = await api.get<{ success: boolean; data: SupplierDto[] }>('/suppliers');
      setSuppliers(res.data.data || []);
    } catch (err: any) {
      console.error('Failed to load suppliers', err);
    } finally {
      setSuppliersLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      setProductsLoading(true);
      const res = await api.get('/products', { params: { limit: 300 } });
      setProducts(res.data.data.items || []);
    } catch (err: any) {
      console.error('Failed to load products', err);
    } finally {
      setProductsLoading(false);
    }
  };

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

  const fetchRestockRequests = async () => {
    try {
      const res = await api.get('/restock-requests', { params: { limit: 100 } });
      setRestockRequests(res.data.data || []);
    } catch (err: any) {
      console.error('Failed to load restock requests', err);
    }
  };

  // Initial load
  useEffect(() => {
    fetchSuppliers();
    fetchProducts();
    fetchRestockRequests();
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

  // ---------------------------------------------------------------------------
  // Filtered Lists & Statistics
  // ---------------------------------------------------------------------------
  const filteredSuppliers = useMemo(() => {
    let list = [...suppliers];

    // Status filter
    if (supplierStatusFilter !== 'all') {
      list = list.filter((s) => (s.status || 'active') === supplierStatusFilter);
    }

    // Search filter
    if (supplierSearch.trim()) {
      const q = supplierSearch.toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.phone.toLowerCase().includes(q) ||
          (s.altPhone && s.altPhone.toLowerCase().includes(q)) ||
          (s.contactPerson && s.contactPerson.toLowerCase().includes(q)) ||
          (s.contactDesignation && s.contactDesignation.toLowerCase().includes(q)) ||
          (s.email && s.email.toLowerCase().includes(q)) ||
          (s.address && s.address.toLowerCase().includes(q)) ||
          (s.city && s.city.toLowerCase().includes(q)) ||
          (s.suppliedBrands && s.suppliedBrands.toLowerCase().includes(q)) ||
          (s.tradeLicense && s.tradeLicense.toLowerCase().includes(q)) ||
          (s.notes && s.notes.toLowerCase().includes(q))
      );
    }

    // Sorting
    list.sort((a, b) => {
      if (supplierSortBy === 'spend_desc') {
        return (b.totalSpend || 0) - (a.totalSpend || 0);
      }
      if (supplierSortBy === 'orders_desc') {
        return (b.totalOrders || 0) - (a.totalOrders || 0);
      }
      if (supplierSortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [suppliers, supplierSearch, supplierStatusFilter, supplierSortBy]);

  // Suppliers Directory KPI Metrics
  const supplierStats = useMemo(() => {
    const totalVendors = suppliers.length;
    const activeVendors = suppliers.filter((s) => (s.status || 'active') === 'active').length;
    const totalSpendAll = suppliers.reduce((sum, s) => sum + (s.totalSpend || 0), 0);
    const totalOrdersAll = suppliers.reduce((sum, s) => sum + (s.totalOrders || 0), 0);

    return {
      totalVendors,
      activeVendors,
      totalSpendAll,
      totalOrdersAll,
    };
  }, [suppliers]);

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

  // Pending Restock Requests available for PO Import
  const pendingOrApprovedRequests = useMemo(() => {
    return restockRequests.filter(
      (r) => r.status === 'pending' || r.status === 'approved'
    );
  }, [restockRequests]);

  // ---------------------------------------------------------------------------
  // Supplier Modal Handlers
  // ---------------------------------------------------------------------------
  const handleOpenAddSupplier = () => {
    setEditingSupplier(null);
    setSupplierFormTab('basics');
    setSupplierForm({
      name: '',
      phone: '',
      altPhone: '',
      contactPerson: '',
      contactDesignation: '',
      email: '',
      address: '',
      city: '',
      tradeLicense: '',
      suppliedBrands: '',
      paymentTerms: 'Cash on Delivery (COD)',
      bankInfo: '',
      status: 'active',
      notes: '',
    });
    setFormError(null);
    setIsSupplierModalOpen(true);
  };

  const handleOpenEditSupplier = (supplier: SupplierDto) => {
    setEditingSupplier(supplier);
    setSupplierFormTab('basics');
    setSupplierForm({
      name: supplier.name,
      phone: supplier.phone,
      altPhone: supplier.altPhone || '',
      contactPerson: supplier.contactPerson || '',
      contactDesignation: supplier.contactDesignation || '',
      email: supplier.email || '',
      address: supplier.address || '',
      city: supplier.city || '',
      tradeLicense: supplier.tradeLicense || '',
      suppliedBrands: supplier.suppliedBrands || '',
      paymentTerms: supplier.paymentTerms || 'Cash on Delivery (COD)',
      bankInfo: supplier.bankInfo || '',
      status: supplier.status || 'active',
      notes: supplier.notes || '',
    });
    setFormError(null);
    setIsSupplierModalOpen(true);
  };

  const handleOpenSupplierProfile = async (supplier: SupplierDto) => {
    setViewingSupplier(supplier);
    setSupplierProfileLoading(true);
    try {
      const res = await api.get(`/suppliers/${supplier._id}`);
      setViewingSupplier(res.data.data);
    } catch (err: any) {
      console.error('Failed to load supplier profile details', err);
    } finally {
      setSupplierProfileLoading(false);
    }
  };

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!supplierForm.name.trim()) {
      setFormError('Supplier / Company name is required');
      return;
    }
    if (!supplierForm.phone.trim()) {
      setFormError('Primary phone number is required');
      return;
    }

    try {
      setActionLoading(true);
      if (editingSupplier) {
        await api.put(`/suppliers/${editingSupplier._id}`, supplierForm);
        toast.success(`Supplier "${supplierForm.name}" updated successfully`);
      } else {
        await api.post('/suppliers', supplierForm);
        toast.success(`Supplier "${supplierForm.name}" registered successfully`);
      }

      setIsSupplierModalOpen(false);
      fetchSuppliers();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to save supplier profile';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteSupplier = async (supplier: SupplierDto) => {
    const isConfirmed = await confirm({
      title: 'Delete Supplier',
      message: `Are you sure you want to remove supplier "${supplier.name}"? This action cannot be undone if no purchase orders are linked.`,
      confirmText: 'Delete Supplier',
      type: 'danger',
    });

    if (!isConfirmed) return;

    try {
      setActionLoading(true);
      await api.delete(`/suppliers/${supplier._id}`);
      toast.success(`Supplier "${supplier.name}" removed successfully`);
      if (viewingSupplier?._id === supplier._id) {
        setViewingSupplier(null);
      }
      fetchSuppliers();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete supplier');
    } finally {
      setActionLoading(false);
    }
  };

  // Inline Quick-Add Supplier inside Create PO Modal
  const handleInlineSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineSupplierForm.name.trim()) {
      toast.error('Supplier name is required');
      return;
    }
    if (!inlineSupplierForm.phone.trim()) {
      toast.error('Supplier phone number is required');
      return;
    }

    try {
      setInlineSupplierLoading(true);
      const res = await api.post('/suppliers', inlineSupplierForm);
      const newSup: SupplierDto = res.data.data;
      toast.success(`Supplier "${newSup.name}" added & selected!`);

      setSuppliers((prev) => [newSup, ...prev]);
      setPoForm((prev) => ({ ...prev, supplierId: newSup._id }));
      setIsInlineSupplierOpen(false);
      setInlineSupplierForm({
        name: '',
        phone: '',
        contactPerson: '',
        email: '',
        address: '',
        city: '',
        notes: '',
      });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add supplier');
    } finally {
      setInlineSupplierLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Create Purchase Order Handlers
  // ---------------------------------------------------------------------------
  const handleOpenCreatePo = (preselectedSupplierId?: string, initialItem?: PoItemRow) => {
    if (suppliers.length === 0) {
      toast.warning('Please register at least one supplier before creating a Purchase Order.');
      handleOpenAddSupplier();
      return;
    }

    let defaultItems: PoItemRow[] = [];
    if (initialItem) {
      defaultItems = [initialItem];
    } else if (products[0]) {
      defaultItems = [
        {
          productId: products[0]._id,
          productName: products[0].name,
          sku: products[0].sku,
          unit: products[0].unit,
          currentStock: products[0].stock,
          qtyOrdered: 10,
          unitCost: products[0].purchasePrice || 0,
        },
      ];
    }

    setPoForm({
      supplierId: preselectedSupplierId || suppliers[0]._id,
      status: 'ordered',
      notes: '',
      items: defaultItems,
    });
    setFormError(null);
    setIsInlineSupplierOpen(false);
    setIsImportPanelOpen(false);
    setIsPoModalOpen(true);
  };

  const handleAddItemToPo = () => {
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

  // Import single restock request into PO items
  const handleImportRestockItem = (req: RestockRequestDto) => {
    const product = req.product;
    if (!product) return;

    const existingIndex = poForm.items.findIndex((it) => it.productId === product._id);
    if (existingIndex >= 0) {
      toast.info(`"${product.name}" is already in the order. Quantity increased by ${req.requestedQty}.`);
      setPoForm((prev) => {
        const updated = [...prev.items];
        updated[existingIndex].qtyOrdered = Number(
          (updated[existingIndex].qtyOrdered + req.requestedQty).toFixed(3)
        );
        return { ...prev, items: updated };
      });
      return;
    }

    setPoForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          productId: product._id,
          productName: product.name,
          sku: product.sku,
          unit: product.unit,
          currentStock: product.stock,
          qtyOrdered: req.requestedQty,
          unitCost: product.purchasePrice || 0,
        },
      ],
    }));

    toast.success(`Added "${product.name}" (${req.requestedQty} ${product.unit}) to order`);
  };

  // Batch import all pending restock requests into PO
  const handleImportAllRestock = () => {
    if (pendingOrApprovedRequests.length === 0) return;

    setPoForm((prev) => {
      const currentMap = new Map<string, PoItemRow>();
      prev.items.forEach((it) => currentMap.set(it.productId, { ...it }));

      pendingOrApprovedRequests.forEach((req) => {
        const p = req.product;
        if (!p) return;
        if (currentMap.has(p._id)) {
          const row = currentMap.get(p._id)!;
          row.qtyOrdered = Number((row.qtyOrdered + req.requestedQty).toFixed(3));
        } else {
          currentMap.set(p._id, {
            productId: p._id,
            productName: p.name,
            sku: p.sku,
            unit: p.unit,
            currentStock: p.stock,
            qtyOrdered: req.requestedQty,
            unitCost: p.purchasePrice || 0,
          });
        }
      });

      return {
        ...prev,
        items: Array.from(currentMap.values()),
      };
    });

    toast.success(`Imported ${pendingOrApprovedRequests.length} restock demand(s) into this order!`);
    setIsImportPanelOpen(false);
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

  // ---------------------------------------------------------------------------
  // Goods Receiving Handlers (with Batch & Expiry dates)
  // ---------------------------------------------------------------------------
  const handleOpenReceiveModal = (order: PurchaseOrderDto) => {
    setReceivingOrder(order);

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
          receiveNow: remaining,
          newUnitCost: it.unitCost,
          batchNo: targetProd?.batchNo || '',
          mfgDate: targetProd?.mfgDate ? targetProd.mfgDate.slice(0, 10) : '',
          expDate: targetProd?.expDate ? targetProd.expDate.slice(0, 10) : '',
        };
      })
      .filter((r) => r.remainingQty > 0);

    setReceiveRows(rows);
    setFormError(null);
    setIsReceiveModalOpen(true);
  };

  const handleReceiveRowChange = (
    index: number,
    field: keyof ReceiveItemRow,
    value: any
  ) => {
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
          batchNo: r.batchNo?.trim() || undefined,
          mfgDate: r.mfgDate || undefined,
          expDate: r.expDate || undefined,
        })),
      };

      const res = await api.post(`/purchase-orders/${receivingOrder._id}/receive`, payload);
      toast.success(
        res.data.message ||
          'Goods received! Inventory stock, batch & expiry updated, and salesman restock requests auto-fulfilled.'
      );
      setIsReceiveModalOpen(false);
      setReceivingOrder(null);
      fetchPurchaseOrders(poPagination.page);
      fetchProducts();
      fetchRestockRequests();
      fetchSuppliers(); // Refresh spend stats
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to process goods receiving';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Change PO Status (Ordered / Cancelled)
  // ---------------------------------------------------------------------------
  const handleUpdateStatus = async (orderId: string, newStatus: 'ordered' | 'cancelled') => {
    const isConfirmed = await confirm({
      title: newStatus === 'cancelled' ? 'Cancel Purchase Order' : 'Dispatch Purchase Order',
      message:
        newStatus === 'cancelled'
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

  // Status Badge Renderer for PO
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
                  ? 'Manage registered vendor profiles, commercial terms, bank accounts, and order history'
                  : 'Vendor restock orders, in-transit deliveries, and goods receiving with automatic ledger updates'}
              </p>
            </div>
          </div>
        </div>

        {/* Top Header Action Buttons */}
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
                <Plus className="w-4 h-4" />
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
      {/* VIEW 1: PURCHASE ORDERS (RESTOCK ORDERS)                                 */}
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
                  Pending Delivery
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

            <div className="flex items-center gap-2.5 flex-wrap">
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

                      return (
                        <tr key={order._id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-bold text-slate-900">{order.poNumber}</div>
                            <div className="text-xs text-slate-400 mt-0.5">
                              {new Date(order.createdAt).toLocaleDateString('en-US', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <div className="font-bold text-slate-900">{supplierName}</div>
                            {supplierPhone && (
                              <div className="text-xs text-slate-400">{supplierPhone}</div>
                            )}
                          </td>

                          <td className="px-6 py-4">
                            <div className="text-xs font-bold text-slate-800">
                              {order.items.length} product{order.items.length > 1 ? 's' : ''}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 truncate max-w-xs">
                              {order.items.map((it) => it.productName).join(', ')}
                            </div>
                          </td>

                          <td className="px-6 py-4 font-black text-slate-900">
                            ৳{order.totalAmount.toFixed(2)}
                          </td>

                          <td className="px-6 py-4">{renderStatusBadge(order.status)}</td>

                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setViewingOrder(order)}
                                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                                title="View Order Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>

                              {(order.status === 'ordered' ||
                                order.status === 'partially_received') && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenReceiveModal(order)}
                                  className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 font-bold px-3 py-1.5 rounded-xl text-xs transition-colors shadow-2xs"
                                  title="Receive Goods & Increment Stock"
                                >
                                  <Truck className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Receive</span>
                                </button>
                              )}

                              {order.status === 'draft' && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(order._id, 'ordered')}
                                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-1.5 rounded-lg transition-colors"
                                  title="Dispatch to Supplier"
                                >
                                  <span>Dispatch</span>
                                </button>
                              )}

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
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 2: SUPPLIERS DIRECTORY (UPGRADED VENDOR PORTAL)                     */}
      {/* ========================================================================= */}
      {currentTab === 'suppliers' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Top KPI Cards for Suppliers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Registered Vendors
                </p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">
                  {supplierStats.totalVendors}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                <Building2 className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                  Active Partners
                </p>
                <h3 className="text-2xl font-black text-emerald-700 mt-1">
                  {supplierStats.activeVendors}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                  Total Procurement Spend
                </p>
                <h3 className="text-2xl font-black text-indigo-700 mt-1">
                  ৳{supplierStats.totalSpendAll.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <TrendingUp className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                  Total Purchase Orders
                </p>
                <h3 className="text-2xl font-black text-amber-700 mt-1">
                  {supplierStats.totalOrdersAll} POs
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Boxes className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Search, Filter & Sort Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by vendor, contact person, phone, email, address, or supplied brands..."
                value={supplierSearch}
                onChange={(e) => setSupplierSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
              />
            </div>

            <div className="flex items-center gap-2.5 flex-wrap justify-between md:justify-end">
              {/* Status Filter */}
              <select
                value={supplierStatusFilter}
                onChange={(e) => setSupplierStatusFilter(e.target.value as any)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="all">All Vendors</option>
                <option value="active">Active Partners</option>
                <option value="inactive">Inactive</option>
              </select>

              {/* Sort By */}
              <select
                value={supplierSortBy}
                onChange={(e) => setSupplierSortBy(e.target.value as any)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="name">Sort: Name (A-Z)</option>
                <option value="spend_desc">Sort: Highest Spend (৳)</option>
                <option value="orders_desc">Sort: Most Orders</option>
                <option value="newest">Sort: Recently Added</option>
              </select>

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
                {supplierSearch || supplierStatusFilter !== 'all'
                  ? 'No vendor matched your search keywords or filter criteria.'
                  : 'Add registered suppliers to manage procurements and track orders.'}
              </p>
              {supplierSearch || supplierStatusFilter !== 'all' ? (
                <button
                  type="button"
                  onClick={() => {
                    setSupplierSearch('');
                    setSupplierStatusFilter('all');
                  }}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset Search Filter</span>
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
            /* ==================== 1. ENHANCED GRID CARDS VIEW ==================== */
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
                          <h3
                            onClick={() => handleOpenSupplierProfile(supplier)}
                            className="font-extrabold text-slate-900 text-base leading-tight truncate group-hover:text-emerald-700 transition-colors cursor-pointer"
                            title="Click to view full vendor profile"
                          >
                            {supplier.name}
                          </h3>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            {(supplier.status || 'active') === 'active' ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                Active Partner
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                                Inactive
                              </span>
                            )}

                            {supplier.contactPerson && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                                <User className="w-2.5 h-2.5 text-slate-400" />
                                {supplier.contactPerson}
                                {supplier.contactDesignation && (
                                  <span className="text-slate-400">({supplier.contactDesignation})</span>
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenSupplierProfile(supplier)}
                          className="p-1.5 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                          title="View Vendor Profile & History"
                        >
                          <Eye className="w-3.5 h-3.5" />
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
                    </div>

                    {/* Contact Pills: Phone & Email */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <a
                        href={`tel:${supplier.phone}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-700 bg-slate-50 hover:bg-slate-100 border border-slate-200/70 px-2.5 py-1 rounded-xl transition-colors"
                        title="Click to Call"
                      >
                        <Phone className="w-3 h-3 text-emerald-600" />
                        <span>{supplier.phone}</span>
                      </a>

                      {supplier.email && (
                        <a
                          href={`mailto:${supplier.email}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-indigo-700 bg-slate-50 hover:bg-slate-100 border border-slate-200/70 px-2.5 py-1 rounded-xl transition-colors truncate max-w-[170px]"
                          title="Send Email"
                        >
                          <Mail className="w-3 h-3 text-indigo-500" />
                          <span className="truncate">{supplier.email}</span>
                        </a>
                      )}
                    </div>

                    {/* Warehouse Address & City */}
                    {supplier.address && (
                      <div className="flex items-start gap-2 text-xs text-slate-600 bg-slate-50/80 border border-slate-100 p-2.5 rounded-xl">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                        <span className="line-clamp-2 leading-relaxed">
                          {supplier.address}
                          {supplier.city ? `, ${supplier.city}` : ''}
                        </span>
                      </div>
                    )}

                    {/* Supplied Brands or Specialty Notes */}
                    {(supplier.suppliedBrands || supplier.notes) && (
                      <div className="text-xs text-slate-500 italic line-clamp-2 pl-0.5">
                        {supplier.suppliedBrands ? (
                          <span>
                            <strong className="not-italic text-slate-700 font-semibold">Lines:</strong>{' '}
                            {supplier.suppliedBrands}
                          </span>
                        ) : (
                          `"${supplier.notes}"`
                        )}
                      </div>
                    )}

                    {/* Commercial / Procurement Stats Pill */}
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 text-slate-600 font-bold">
                        <Boxes className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{supplier.totalOrders || 0} Purchase Order{(supplier.totalOrders || 0) === 1 ? '' : 's'}</span>
                      </div>
                      <div className="font-black text-slate-900">
                        ৳{(supplier.totalSpend || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer: Date Added, View Profile & 1-Click Create PO */}
                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleOpenSupplierProfile(supplier)}
                      className="text-[11px] font-bold text-slate-500 hover:text-emerald-700 flex items-center gap-1 transition-colors"
                    >
                      <span>View Profile</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>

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
            /* ==================== 2. COMPACT TABLE VIEW ==================== */
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-4">SUPPLIER & BRANDS</th>
                      <th className="px-6 py-4">CONTACT REPRESENTATIVE</th>
                      <th className="px-6 py-4">PHONE & EMAIL</th>
                      <th className="px-6 py-4">WAREHOUSE / LOCATION</th>
                      <th className="px-6 py-4">ORDERS & TOTAL SPEND</th>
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
                              <div
                                onClick={() => handleOpenSupplierProfile(supplier)}
                                className="font-bold text-slate-900 text-sm hover:text-emerald-700 cursor-pointer"
                              >
                                {supplier.name}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                {(supplier.status || 'active') === 'active' ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                                    Active Partner
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                                    Inactive
                                  </span>
                                )}
                                {supplier.suppliedBrands && (
                                  <span className="text-[10px] text-slate-400 truncate max-w-[150px]">
                                    • {supplier.suppliedBrands}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-800">
                            {supplier.contactPerson || '—'}
                          </div>
                          {supplier.contactDesignation && (
                            <div className="text-[10px] text-slate-400">
                              {supplier.contactDesignation}
                            </div>
                          )}
                        </td>

                        <td className="px-6 py-4">
                          <div className="space-y-1">
                            <a
                              href={`tel:${supplier.phone}`}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-emerald-700"
                            >
                              <Phone className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{supplier.phone}</span>
                            </a>
                            {supplier.email && (
                              <div>
                                <a
                                  href={`mailto:${supplier.email}`}
                                  className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 hover:text-indigo-600"
                                >
                                  <Mail className="w-3 h-3 text-slate-400" />
                                  <span>{supplier.email}</span>
                                </a>
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="px-6 py-4 max-w-xs text-slate-600">
                          {supplier.address ? (
                            <div>
                              <span>{supplier.address}</span>
                              {supplier.city && (
                                <span className="block text-[10px] text-slate-400">{supplier.city}</span>
                              )}
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>

                        <td className="px-6 py-4">
                          <div className="font-extrabold text-slate-900">
                            ৳{(supplier.totalSpend || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </div>
                          <div className="text-[10px] text-slate-400 font-medium">
                            {supplier.totalOrders || 0} order{(supplier.totalOrders || 0) === 1 ? '' : 's'} placed
                          </div>
                        </td>

                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenSupplierProfile(supplier)}
                              className="p-1.5 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="View Vendor Profile & History"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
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
      {/* MODAL 1: ADD / EDIT SUPPLIER (UPGRADED COMPREHENSIVE VENDOR PROFILE)       */}
      {/* ========================================================================= */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-100 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {editingSupplier ? 'Edit Vendor Profile' : 'Register New Vendor / Supplier'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Maintain accurate vendor contact, commercial terms & warehouse details
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSupplierModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Internal Section Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-100 pt-3 pb-2 text-xs font-bold text-slate-500 overflow-x-auto">
              <button
                type="button"
                onClick={() => setSupplierFormTab('basics')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  supplierFormTab === 'basics'
                    ? 'bg-emerald-50 text-emerald-700 font-extrabold'
                    : 'hover:text-slate-800'
                }`}
              >
                1. Company Basics
              </button>
              <button
                type="button"
                onClick={() => setSupplierFormTab('contact')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  supplierFormTab === 'contact'
                    ? 'bg-emerald-50 text-emerald-700 font-extrabold'
                    : 'hover:text-slate-800'
                }`}
              >
                2. Contact Representative
              </button>
              <button
                type="button"
                onClick={() => setSupplierFormTab('warehouse')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  supplierFormTab === 'warehouse'
                    ? 'bg-emerald-50 text-emerald-700 font-extrabold'
                    : 'hover:text-slate-800'
                }`}
              >
                3. Warehouse Location
              </button>
              <button
                type="button"
                onClick={() => setSupplierFormTab('terms')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  supplierFormTab === 'terms'
                    ? 'bg-emerald-50 text-emerald-700 font-extrabold'
                    : 'hover:text-slate-800'
                }`}
              >
                4. Commercial & Banking
              </button>
            </div>

            {formError && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveSupplier} className="mt-4 space-y-4">
              {/* TAB 1: COMPANY BASICS */}
              {supplierFormTab === 'basics' && (
                <div className="space-y-4 animate-in fade-in">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Supplier / Company Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Meghna Group of Industries (Fresh) or Pran-RFL Foods Ltd"
                      value={supplierForm.name}
                      onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Supplied Brands / Product Lines
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Soybean Oil, Flour, Sugar, Mineral Water"
                        value={supplierForm.suppliedBrands}
                        onChange={(e) => setSupplierForm({ ...supplierForm, suppliedBrands: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Partnership Status
                      </label>
                      <select
                        value={supplierForm.status}
                        onChange={(e) => setSupplierForm({ ...supplierForm, status: e.target.value as any })}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      >
                        <option value="active">Active Partner (Regular Procurement)</option>
                        <option value="inactive">Inactive (Archived / Suspended)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Trade License / BIN / Tax ID (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. TRAD/DNCC/021948 or BIN: 001928374-0101"
                      value={supplierForm.tradeLicense}
                      onChange={(e) => setSupplierForm({ ...supplierForm, tradeLicense: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: CONTACT REPRESENTATIVE */}
              {supplierFormTab === 'contact' && (
                <div className="space-y-4 animate-in fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Contact Person Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Md. Tanvir Hossain"
                        value={supplierForm.contactPerson}
                        onChange={(e) => setSupplierForm({ ...supplierForm, contactPerson: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Designation / Role
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Area Sales Manager / Territory Officer"
                        value={supplierForm.contactDesignation}
                        onChange={(e) => setSupplierForm({ ...supplierForm, contactDesignation: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Primary Phone Number <span className="text-rose-500">*</span>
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
                        Alternative Phone (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 01822334455 / 02-9887766"
                        value={supplierForm.altPhone}
                        onChange={(e) => setSupplierForm({ ...supplierForm, altPhone: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Business Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="e.g. orders@fresh-bd.com or sales@pran-rfl.com"
                      value={supplierForm.email}
                      onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: WAREHOUSE LOCATION */}
              {supplierFormTab === 'warehouse' && (
                <div className="space-y-4 animate-in fade-in">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Warehouse / Depot Street Address
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Plot 15, Road 34, Tejgaon Industrial Area"
                      value={supplierForm.address}
                      onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      City / District
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Dhaka, Chittagong, Gazipur, Narayanganj"
                      value={supplierForm.city}
                      onChange={(e) => setSupplierForm({ ...supplierForm, city: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                    />
                  </div>
                </div>
              )}

              {/* TAB 4: COMMERCIAL & BANKING */}
              {supplierFormTab === 'terms' && (
                <div className="space-y-4 animate-in fade-in">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Agreed Payment Terms
                    </label>
                    <select
                      value={supplierForm.paymentTerms}
                      onChange={(e) => setSupplierForm({ ...supplierForm, paymentTerms: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    >
                      <option value="Cash on Delivery (COD)">Cash on Delivery (COD)</option>
                      <option value="Net 7 Days">Net 7 Days Credit</option>
                      <option value="Net 15 Days">Net 15 Days Credit</option>
                      <option value="Net 30 Days">Net 30 Days Credit</option>
                      <option value="Advance Payment">100% Advance Payment</option>
                      <option value="50% Advance, 50% on Delivery">50% Advance, 50% on Delivery</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Bank / Mobile Banking Details (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Dutch-Bangla Bank, A/C: 115.120.98765, or bKash Merchant: 017..."
                      value={supplierForm.bankInfo}
                      onChange={(e) => setSupplierForm({ ...supplierForm, bankInfo: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Special Agreements & Distribution Notes
                    </label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Delivery every Monday & Thursday morning. Free replacement for damaged cartons."
                      value={supplierForm.notes}
                      onChange={(e) => setSupplierForm({ ...supplierForm, notes: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 resize-none"
                    />
                  </div>
                </div>
              )}

              {/* Form Navigation Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  {supplierFormTab === 'basics' && 'Step 1 of 4: Company'}
                  {supplierFormTab === 'contact' && 'Step 2 of 4: Contact'}
                  {supplierFormTab === 'warehouse' && 'Step 3 of 4: Location'}
                  {supplierFormTab === 'terms' && 'Step 4 of 4: Terms & Banking'}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsSupplierModalOpen(false)}
                    className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  {supplierFormTab !== 'terms' ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (supplierFormTab === 'basics') setSupplierFormTab('contact');
                        else if (supplierFormTab === 'contact') setSupplierFormTab('warehouse');
                        else if (supplierFormTab === 'warehouse') setSupplierFormTab('terms');
                      }}
                      className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors"
                    >
                      Next Section →
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 disabled:opacity-50"
                    >
                      {actionLoading ? 'Saving Profile...' : editingSupplier ? 'Update Vendor' : 'Save & Register Vendor'}
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1B: VIEW FULL SUPPLIER PROFILE & ORDER HISTORY                      */}
      {/* ========================================================================= */}
      {viewingSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-slate-100 my-8">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-black text-lg shadow-sm">
                  {viewingSupplier.name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-black text-slate-900">{viewingSupplier.name}</h3>
                    {(viewingSupplier.status || 'active') === 'active' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                        Active Partner
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                        Inactive
                      </span>
                    )}
                  </div>
                  {viewingSupplier.tradeLicense && (
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                      Lic/BIN: {viewingSupplier.tradeLicense}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const s = viewingSupplier;
                    setViewingSupplier(null);
                    handleOpenEditSupplier(s);
                  }}
                  className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
                  title="Edit Vendor"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewingSupplier(null)}
                  className="text-slate-400 hover:text-slate-600 p-2 rounded-xl hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content Body */}
            <div className="mt-5 space-y-5">
              {/* Top Quick Actions Bar */}
              <div className="p-3 bg-slate-50 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <a
                    href={`tel:${viewingSupplier.phone}`}
                    className="inline-flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-xl font-bold text-slate-800 hover:text-emerald-700 transition-colors shadow-2xs"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Call: {viewingSupplier.phone}</span>
                  </a>

                  {viewingSupplier.email && (
                    <a
                      href={`mailto:${viewingSupplier.email}`}
                      className="inline-flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-xl font-bold text-slate-800 hover:text-indigo-700 transition-colors shadow-2xs"
                    >
                      <Mail className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Email: {viewingSupplier.email}</span>
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const sid = viewingSupplier._id;
                    setViewingSupplier(null);
                    handleOpenCreatePo(sid);
                  }}
                  className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-1.5 rounded-xl shadow-xs transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Issue Purchase Order</span>
                </button>
              </div>

              {/* Information Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Panel 1: Contact & Location */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3 text-xs">
                  <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-emerald-600" />
                    <span>Representative & Location</span>
                  </div>

                  <div className="space-y-2 text-slate-600">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Contact Person:</span>
                      <strong className="text-slate-900">
                        {viewingSupplier.contactPerson || '—'}
                        {viewingSupplier.contactDesignation && (
                          <span className="font-normal text-slate-500"> ({viewingSupplier.contactDesignation})</span>
                        )}
                      </strong>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-400">Alternative Phone:</span>
                      <span>{viewingSupplier.altPhone || '—'}</span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-400">City / District:</span>
                      <strong className="text-slate-800">{viewingSupplier.city || '—'}</strong>
                    </div>

                    <div>
                      <span className="text-slate-400 block mb-0.5">Warehouse Address:</span>
                      <span className="text-slate-800 leading-relaxed">
                        {viewingSupplier.address || '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Panel 2: Commercial Terms & Banking */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3 text-xs">
                  <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-indigo-600" />
                    <span>Terms & Procurement Volume</span>
                  </div>

                  <div className="space-y-2 text-slate-600">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Payment Terms:</span>
                      <strong className="text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded font-bold">
                        {viewingSupplier.paymentTerms || 'Standard Terms'}
                      </strong>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Orders Placed:</span>
                      <strong className="text-slate-900">{viewingSupplier.totalOrders || 0} POs</strong>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Purchase Spend:</span>
                      <strong className="text-emerald-700 text-sm font-black">
                        ৳{(viewingSupplier.totalSpend || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </strong>
                    </div>

                    {viewingSupplier.bankInfo && (
                      <div>
                        <span className="text-slate-400 block mb-0.5">Bank / Mobile Account:</span>
                        <span className="font-mono text-[11px] text-slate-800 bg-white p-1.5 rounded-lg border border-slate-200 block">
                          {viewingSupplier.bankInfo}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Supplied Brands / Product Lines Quote */}
              {(viewingSupplier.suppliedBrands || viewingSupplier.notes) && (
                <div className="p-3.5 bg-emerald-50/50 border border-emerald-100 rounded-2xl text-xs space-y-1">
                  {viewingSupplier.suppliedBrands && (
                    <div>
                      <span className="font-bold text-emerald-900">Distributed Brands & Lines:</span>{' '}
                      <span className="text-emerald-800">{viewingSupplier.suppliedBrands}</span>
                    </div>
                  )}
                  {viewingSupplier.notes && (
                    <p className="text-slate-600 italic">"{viewingSupplier.notes}"</p>
                  )}
                </div>
              )}

              {/* Linked Purchase Orders History Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-700">
                  <span>Recent Purchase Orders with {viewingSupplier.name}</span>
                  <span className="text-[11px] text-slate-400">
                    {viewingSupplier.recentOrders?.length || 0} order(s) listed
                  </span>
                </div>

                {supplierProfileLoading ? (
                  <div className="p-8 text-center text-xs text-slate-400">Loading purchase history...</div>
                ) : !viewingSupplier.recentOrders || viewingSupplier.recentOrders.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    No purchase orders have been issued to this vendor yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-52 overflow-y-auto text-xs">
                    {viewingSupplier.recentOrders.map((po) => (
                      <div key={po._id} className="p-3 flex items-center justify-between hover:bg-slate-50 transition-colors">
                        <div>
                          <div className="font-bold text-slate-900">{po.poNumber}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {new Date(po.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}{' '}
                            • {po.items?.length || 0} item(s)
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div className="font-black text-slate-900">৳{po.totalAmount.toFixed(2)}</div>
                            <div className="mt-0.5">{renderStatusBadge(po.status)}</div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setViewingSupplier(null);
                              setViewingOrder(po);
                            }}
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
                            title="View Full PO Details"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Close Button */}
              <div className="pt-2 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setViewingSupplier(null)}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 rounded-xl text-xs transition-colors"
                >
                  Close Profile
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: CREATE PURCHASE ORDER (WITH INLINE SUPPLIER & DEMAND IMPORT)     */}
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
              {/* Top Controls: Supplier with Inline Creator & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Select Supplier <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsInlineSupplierOpen(!isInlineSupplierOpen)}
                      className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{isInlineSupplierOpen ? 'Close' : '+ Quick Add Supplier'}</span>
                    </button>
                  </div>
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

              {/* Inline Quick-Add Supplier Box */}
              {isInlineSupplierOpen && (
                <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-3 animate-in fade-in slide-in-from-top-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-emerald-700" />
                      Add New Supplier Inline
                    </span>
                    <span className="text-[11px] text-emerald-700">
                      Creates vendor & selects immediately
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Vendor / Company Name *"
                      value={inlineSupplierForm.name}
                      onChange={(e) =>
                        setInlineSupplierForm({ ...inlineSupplierForm, name: e.target.value })
                      }
                      className="px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />
                    <input
                      type="text"
                      placeholder="Phone Number *"
                      value={inlineSupplierForm.phone}
                      onChange={(e) =>
                        setInlineSupplierForm({ ...inlineSupplierForm, phone: e.target.value })
                      }
                      className="px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />
                    <input
                      type="text"
                      placeholder="Contact Person (Optional)"
                      value={inlineSupplierForm.contactPerson}
                      onChange={(e) =>
                        setInlineSupplierForm({ ...inlineSupplierForm, contactPerson: e.target.value })
                      }
                      className="px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />
                    <input
                      type="email"
                      placeholder="Email Address (Optional)"
                      value={inlineSupplierForm.email}
                      onChange={(e) =>
                        setInlineSupplierForm({ ...inlineSupplierForm, email: e.target.value })
                      }
                      className="px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsInlineSupplierOpen(false)}
                      className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={inlineSupplierLoading}
                      onClick={handleInlineSaveSupplier}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs disabled:opacity-50"
                    >
                      {inlineSupplierLoading ? 'Saving...' : 'Save & Select Supplier'}
                    </button>
                  </div>
                </div>
              )}

              {/* Import from Restock Requests Banner & Panel */}
              {pendingOrApprovedRequests.length > 0 && (
                <div className="border border-indigo-100 bg-indigo-50/50 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                        <ShoppingBag className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-extrabold text-indigo-950">
                          {pendingOrApprovedRequests.length} Salesman Restock Demand(s) Available
                        </div>
                        <p className="text-[11px] text-indigo-700">
                          Import products flagged by salesmen directly into this Purchase Order
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleImportAllRestock}
                        className="text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-xl shadow-xs transition-colors"
                      >
                        Import All ({pendingOrApprovedRequests.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsImportPanelOpen(!isImportPanelOpen)}
                        className="text-xs font-bold text-indigo-700 hover:text-indigo-900 bg-indigo-100/70 px-2.5 py-1.5 rounded-xl"
                      >
                        {isImportPanelOpen ? 'Hide' : 'Review & Select'}
                      </button>
                    </div>
                  </div>

                  {/* Expandable Requests Picker */}
                  {isImportPanelOpen && (
                    <div className="pt-2 border-t border-indigo-100 max-h-52 overflow-y-auto space-y-2 pr-1">
                      {pendingOrApprovedRequests.map((req) => {
                        const p = req.product;
                        const isAlreadyInPo = poForm.items.some((it) => it.productId === p?._id);

                        return (
                          <div
                            key={req._id}
                            className="bg-white p-2.5 rounded-xl border border-indigo-100 flex items-center justify-between text-xs"
                          >
                            <div>
                              <div className="font-bold text-slate-900">
                                {p?.name}{' '}
                                <span className="text-[10px] text-slate-400">
                                  (Stock: {p?.stock} {p?.unit})
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Requested: <strong>+{req.requestedQty} {p?.unit}</strong>
                                {req.priority === 'urgent' && (
                                  <span className="ml-2 font-bold text-rose-600">🔥 Urgent</span>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleImportRestockItem(req)}
                              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                                isAlreadyInPo
                                  ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              }`}
                            >
                              {isAlreadyInPo ? '+ Add More Qty' : '+ Add to PO'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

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
                    Estimated vendor wholesale invoice total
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
      {/* MODAL 3: GOODS RECEIVING (ATOMIC STOCK + BATCH & EXPIRY DATES)           */}
      {/* ========================================================================= */}
      {isReceiveModalOpen && receivingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 shadow-2xl border border-slate-100 my-8">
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
                    Verify received quantities, record batch & expiry dates to atomically update stock and fulfill restock requests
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
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-extrabold text-slate-500">
                      <tr>
                        <th className="px-3.5 py-3">Product</th>
                        <th className="px-3 py-3">Ordered / Due</th>
                        <th className="px-3 py-3">Qty to Receive Now</th>
                        <th className="px-3 py-3">Unit Cost (৳)</th>
                        <th className="px-3 py-3">Batch / Lot #</th>
                        <th className="px-3 py-3">Mfg Date</th>
                        <th className="px-3 py-3">Exp Date</th>
                        <th className="px-3.5 py-3 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {receiveRows.map((row, index) => (
                        <tr key={row.productId} className="hover:bg-slate-50/50">
                          <td className="px-3.5 py-3">
                            <div className="font-bold text-slate-900">{row.productName}</div>
                            {row.sku && <div className="text-[10px] text-slate-400">{row.sku}</div>}
                          </td>

                          <td className="px-3 py-3 text-slate-600">
                            <div>
                              Ordered: <strong>{row.qtyOrdered}</strong>
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Received: {row.qtyReceived} / Due: {row.remainingQty}
                            </div>
                          </td>

                          <td className="px-3 py-3">
                            <div className="flex items-center gap-1">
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
                              <span className="text-[10px] text-slate-400">{row.unit}</span>
                            </div>
                          </td>

                          <td className="px-3 py-3">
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
                              className="w-20 px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                              title="Updates product wholesale purchase cost in catalog"
                            />
                          </td>

                          <td className="px-3 py-3">
                            <input
                              type="text"
                              placeholder="Batch #"
                              value={row.batchNo || ''}
                              onChange={(e) =>
                                handleReceiveRowChange(index, 'batchNo', e.target.value)
                              }
                              className="w-24 px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none"
                            />
                          </td>

                          <td className="px-3 py-3">
                            <input
                              type="date"
                              value={row.mfgDate || ''}
                              onChange={(e) =>
                                handleReceiveRowChange(index, 'mfgDate', e.target.value)
                              }
                              className="w-28 px-1.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] text-slate-900 focus:outline-none"
                            />
                          </td>

                          <td className="px-3 py-3">
                            <input
                              type="date"
                              value={row.expDate || ''}
                              onChange={(e) =>
                                handleReceiveRowChange(index, 'expDate', e.target.value)
                              }
                              className="w-28 px-1.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-[11px] text-slate-900 focus:outline-none"
                            />
                          </td>

                          <td className="px-3.5 py-3 text-right font-extrabold text-slate-900">
                            ৳{(row.receiveNow * row.newUnitCost).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Informational Banner */}
              <div className="p-3.5 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-start gap-2.5 text-xs text-emerald-900">
                <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <p>
                  Confirming receipt will <strong>atomically increment store stock</strong>, update
                  batch and expiration dates in the product ledger, record an immutable audit entry in
                  the <strong>Stock Movement Ledger</strong>, and auto-fulfill any matching salesman restock demands!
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
