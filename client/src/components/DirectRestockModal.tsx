import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { RestockRequestDto } from '@shopsphere/shared';
import {
  Boxes,
  X,
  PackageCheck,
  RefreshCw,
  DollarSign,
  FileText,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

interface DirectRestockModalProps {
  isOpen: boolean;
  onClose: () => void;
  request: RestockRequestDto | null;
  onSuccess?: () => void;
}

export const DirectRestockModal: React.FC<DirectRestockModalProps> = ({
  isOpen,
  onClose,
  request,
  onSuccess,
}) => {
  const { toast } = useToast();

  const [receivedQty, setReceivedQty] = useState<number>(10);
  const [unitCost, setUnitCost] = useState<number>(0);
  const [batchNo, setBatchNo] = useState<string>('');
  const [mfgDate, setMfgDate] = useState<string>('');
  const [expDate, setExpDate] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (request) {
      setReceivedQty(request.requestedQty || 10);
      setUnitCost(request.product?.purchasePrice || 0);
      setBatchNo(request.product?.batchNo || '');
      setMfgDate(request.product?.mfgDate ? request.product.mfgDate.slice(0, 10) : '');
      setExpDate(request.product?.expDate ? request.product.expDate.slice(0, 10) : '');
      setNotes('Direct restock delivery fulfilled');
    }
  }, [request, isOpen]);

  if (!isOpen || !request) return null;

  const product = request.product;

  const handleFulfill = async (e: React.FormEvent) => {
    e.preventDefault();

    if (receivedQty <= 0) {
      toast.warning('Received quantity must be greater than 0', 'Invalid Quantity');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post(`/restock-requests/${request._id}/fulfill`, {
        receivedQty,
        unitCost: unitCost > 0 ? unitCost : undefined,
        batchNo: batchNo.trim() || undefined,
        mfgDate: mfgDate || undefined,
        expDate: expDate || undefined,
        notes: notes.trim() || undefined,
      });

      toast.success(
        res.data?.message || `Stock replenished successfully!`,
        'Inventory Restocked'
      );
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to replenish inventory stock';
      toast.error(msg, 'Restock Failed');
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
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <PackageCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Replenish Product Stock
              </h3>
              <p className="text-xs text-slate-500">
                Fulfill restock request & increment store inventory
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

        {/* Product Summary Box */}
        <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200/60 mb-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] text-emerald-700 font-bold uppercase">
              {product?.sku}
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
              Current: {product?.stock} {product?.unit}
            </span>
          </div>
          <h4 className="font-extrabold text-sm text-slate-900">{product?.name}</h4>
          <p className="text-[11px] text-slate-600">
            Requested: <strong className="text-slate-900">{request.requestedQty} {product?.unit}</strong> by{' '}
            {typeof request.requestedBy === 'object' ? request.requestedBy.name : 'Salesman'}
          </p>
        </div>

        <form onSubmit={handleFulfill} className="space-y-4 text-xs">
          {/* Received Quantity */}
          <div className="space-y-1.5">
            <label className="block font-bold uppercase text-slate-700">
              Quantity Received & Adding to Stock ({product?.unit}){' '}
              <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min="0.1"
              step="any"
              required
              value={receivedQty}
              onChange={(e) => setReceivedQty(parseFloat(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="e.g. 20"
            />
            <p className="text-[11px] text-slate-500">
              New stock will become:{' '}
              <strong className="text-emerald-700 font-bold">
                {Math.round(((product?.stock || 0) + (receivedQty || 0)) * 100) / 100} {product?.unit}
              </strong>
            </p>
          </div>

          {/* Unit Cost (৳) */}
          <div className="space-y-1.5">
            <label className="block font-bold uppercase text-slate-700">
              Purchase Cost per Unit (৳)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={unitCost}
              onChange={(e) => setUnitCost(parseFloat(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="e.g. 115.00"
            />
            <p className="text-[11px] text-slate-400">
              Optional: updates wholesale unit cost for profit calculation.
            </p>
          </div>

          {/* Batch & Expiry Info (Optional) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase text-slate-700">
                Batch / Lot #
              </label>
              <input
                type="text"
                value={batchNo}
                onChange={(e) => setBatchNo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="e.g. B-2026-X"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase text-slate-700">
                Mfg Date
              </label>
              <input
                type="date"
                value={mfgDate}
                onChange={(e) => setMfgDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase text-slate-700">
                Exp Date
              </label>
              <input
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <label className="block font-bold uppercase text-slate-700">
              Fulfillment Note
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="e.g. Received from local wholesale distributor"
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
              disabled={isSubmitting || receivedQty <= 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm shadow-emerald-600/20 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Adding Stock...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirm & Add Stock</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

