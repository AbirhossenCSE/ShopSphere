import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { ProductDto } from '@shopsphere/shared';
import {
  Boxes,
  X,
  AlertTriangle,
  Send,
  RefreshCw,
  Flame,
  CheckCircle2,
  FileText,
} from 'lucide-react';

interface RestockRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  product?: ProductDto | null;
  products?: ProductDto[];
  onSuccess?: () => void;
}

export const RestockRequestModal: React.FC<RestockRequestModalProps> = ({
  isOpen,
  onClose,
  product: initialProduct,
  products = [],
  onSuccess,
}) => {
  const { toast } = useToast();

  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [requestedQty, setRequestedQty] = useState<number>(10);
  const [priority, setPriority] = useState<'normal' | 'urgent'>('normal');
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Sync selected product when modal opens or initialProduct changes
  useEffect(() => {
    if (initialProduct) {
      setSelectedProductId(initialProduct._id);
      // Auto-set priority to urgent if product is completely out of stock
      if (initialProduct.stock <= 0) {
        setPriority('urgent');
        setReason('Product is completely out of stock on shelf');
      } else if (initialProduct.stock <= (initialProduct.minStock || 5)) {
        setPriority('urgent');
        setReason('Stock running low below alert threshold');
      } else {
        setPriority('normal');
        setReason('');
      }
    } else if (products.length > 0) {
      setSelectedProductId(products[0]._id);
      setPriority('normal');
      setReason('');
    }
  }, [initialProduct, products, isOpen]);

  if (!isOpen) return null;

  const currentProduct =
    initialProduct || products.find((p) => p._id === selectedProductId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedProductId) {
      toast.warning('Please select a product to restock', 'Missing Product');
      return;
    }

    if (requestedQty <= 0) {
      toast.warning('Requested quantity must be at least 1', 'Invalid Quantity');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post('/restock-requests', {
        productId: selectedProductId,
        requestedQty,
        priority,
        reason: reason.trim() || undefined,
      });

      toast.success(
        res.data?.message || 'Restock request sent to Owner for approval!',
        'Request Submitted'
      );
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to submit restock request';
      toast.error(msg, 'Submission Failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Request Product Restock
              </h3>
              <p className="text-xs text-slate-500">
                Send a restock demand to Shop Owner for review & purchasing
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Product Info / Selection */}
          {initialProduct ? (
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-slate-400 uppercase font-bold">
                  SKU: {initialProduct.sku}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    initialProduct.stock <= 0
                      ? 'bg-rose-100 text-rose-800'
                      : initialProduct.stock <= (initialProduct.minStock || 5)
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {initialProduct.stock <= 0
                    ? 'Out of Stock (0)'
                    : `Current Stock: ${initialProduct.stock} ${initialProduct.unit}`}
                </span>
              </div>
              <h4 className="font-extrabold text-sm text-slate-900">
                {initialProduct.name}
              </h4>
              <p className="text-[11px] text-slate-500">
                Selling Price: ৳{initialProduct.sellingPrice.toFixed(2)} / {initialProduct.unit}
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="block font-bold uppercase text-slate-700">
                Select Product <span className="text-rose-500">*</span>
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              >
                <option value="" disabled>Select product from catalog</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.sku}) — Stock: {p.stock} {p.unit}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Requested Quantity */}
          <div className="space-y-1.5">
            <label className="block font-bold uppercase text-slate-700">
              Quantity to Restock ({currentProduct?.unit || 'units'}){' '}
              <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min="1"
              step="1"
              required
              value={requestedQty}
              onChange={(e) => setRequestedQty(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="e.g. 20"
            />
            <p className="text-[11px] text-slate-400">
              Specify how many units or packets should be ordered.
            </p>
          </div>

          {/* Priority Toggle */}
          <div className="space-y-1.5">
            <label className="block font-bold uppercase text-slate-700">
              Restock Urgency / Priority
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPriority('normal')}
                className={`py-2 px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                  priority === 'normal'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Normal Routine</span>
              </button>

              <button
                type="button"
                onClick={() => setPriority('urgent')}
                className={`py-2 px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                  priority === 'urgent'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Urgent (Shelf Empty)</span>
              </button>
            </div>
          </div>

          {/* Reason / Note for Owner */}
          <div className="space-y-1.5">
            <label className="block font-bold uppercase text-slate-700">
              Note / Explanation for Owner
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. High customer demand, multiple customers requested this item today."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-100 border border-slate-200 transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm shadow-emerald-600/20 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Request to Owner</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

