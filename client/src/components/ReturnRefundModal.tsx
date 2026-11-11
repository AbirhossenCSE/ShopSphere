import React, { useState } from 'react';
import { SaleDto } from '@shopsphere/shared';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  RotateCcw,
  X,
  AlertTriangle,
  CheckCircle2,
  Package,
  Minus,
  Plus,
  ArrowRight,
  ShieldAlert,
  Phone,
  Calendar,
  Receipt
} from 'lucide-react';

interface ReturnRefundModalProps {
  sale: SaleDto;
  onClose: () => void;
  onSuccess: (updatedSale: SaleDto, refundAmount: number) => void;
}

const PRESET_REASONS = [
  'Customer changed mind / does not need',
  'Defective or damaged product',
  'Wrong item scanned by cashier',
  'Expired or near expiry date',
  'Customer exchanged for other item',
  'Quality complaint',
  'Other / Custom reason',
];

export const ReturnRefundModal: React.FC<ReturnRefundModalProps> = ({
  sale,
  onClose,
  onSuccess,
}) => {
  const { toast } = useToast();

  // State: mapping of productId -> returnQty
  const [returnQuantities, setReturnQuantities] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    sale.items.forEach((item) => {
      const pid = typeof item.product === 'object' ? (item.product as any)._id : item.product;
      initial[pid] = 0;
    });
    return initial;
  });

  const [selectedReason, setSelectedReason] = useState<string>(PRESET_REASONS[0]);
  const [customReason, setCustomReason] = useState<string>('');
  const [condition, setCondition] = useState<'resellable' | 'damaged' | 'expired'>('resellable');
  const [restockToInventory, setRestockToInventory] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Proportional discount ratio
  const discountRatio = sale.subtotal > 0 ? (sale.discount || 0) / sale.subtotal : 0;

  // Helper to get productId
  const getProductId = (item: any): string => {
    return typeof item.product === 'object' ? item.product._id : item.product;
  };

  // Helper to get remaining returnable qty for an item
  const getRemainingQty = (item: any): number => {
    const returned = item.returnedQty || 0;
    return Math.max(0, Number((item.qty - returned).toFixed(3)));
  };

  // Update return quantity for a specific product
  const handleQtyChange = (productId: string, newQty: number, maxQty: number) => {
    const clamped = Math.max(0, Math.min(newQty, maxQty));
    setReturnQuantities((prev) => ({
      ...prev,
      [productId]: Number(clamped.toFixed(3)),
    }));
  };

  // Quick Action: Return All Remaining Items (Full Void)
  const handleSelectAll = () => {
    const allRemaining: Record<string, number> = {};
    sale.items.forEach((item) => {
      const pid = getProductId(item);
      allRemaining[pid] = getRemainingQty(item);
    });
    setReturnQuantities(allRemaining);
  };

  // Quick Action: Clear all return selections
  const handleClearAll = () => {
    const cleared: Record<string, number> = {};
    sale.items.forEach((item) => {
      const pid = getProductId(item);
      cleared[pid] = 0;
    });
    setReturnQuantities(cleared);
  };

  // Calculate total refund and items count
  let totalRefundAmount = 0;
  let totalReturnedItemsCount = 0;
  let allRemainingFullyReturned = true;

  sale.items.forEach((item) => {
    const pid = getProductId(item);
    const returnQty = returnQuantities[pid] || 0;
    const remaining = getRemainingQty(item);

    if (returnQty < remaining - 0.0001) {
      allRemainingFullyReturned = false;
    }

    if (returnQty > 0) {
      totalReturnedItemsCount += 1;
      const effectiveUnitPrice = item.unitPrice * (1 - discountRatio);
      const lineRefund = effectiveUnitPrice * returnQty;
      totalRefundAmount += lineRefund;
    }
  });

  totalRefundAmount = Number(totalRefundAmount.toFixed(2));

  // Submit return
  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const itemsToReturn = sale.items
      .map((item) => {
        const pid = getProductId(item);
        const qty = returnQuantities[pid] || 0;
        return {
          productId: pid,
          quantity: qty,
          condition,
          restockToInventory: condition === 'resellable' ? restockToInventory : false,
        };
      })
      .filter((it) => it.quantity > 0);

    if (itemsToReturn.length === 0) {
      setError('Please select at least one item and quantity to return.');
      return;
    }

    const finalReason = selectedReason === 'Other / Custom reason'
      ? customReason.trim()
      : selectedReason;

    if (!finalReason) {
      setError('Please specify a reason for the return.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post<{
        success: boolean;
        message: string;
        data: { sale: SaleDto; refundAmount: number; isFullyVoided: boolean };
      }>(`/sales/${sale._id}/return`, {
        items: itemsToReturn,
        reason: finalReason,
        refundMethod: sale.paymentMethod,
      });

      toast.success(
        `Refund of ৳${res.data.data.refundAmount.toFixed(2)} processed for ${sale.invoiceNo}!`,
        res.data.data.isFullyVoided ? 'Invoice Fully Voided' : 'Partial Return Processed'
      );

      onSuccess(res.data.data.sale, res.data.data.refundAmount);
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to process product return';
      setError(msg);
      toast.error(msg, 'Return Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-100 max-h-[92vh] flex flex-col animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg text-slate-900">
                  Customer Return & Refund
                </h3>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {sale.invoiceNo}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Select individual items to refund, or return all items to void receipt
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Invoice Info Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 text-xs">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Customer</span>
            <span className="font-semibold text-slate-800">
              {sale.customerPhone || sale.customerName || 'Walk-in'}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Bill Amount</span>
            <span className="font-extrabold text-slate-900">৳{sale.total.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Paid Via</span>
            <span className="font-bold text-slate-700 uppercase text-[11px]">{sale.paymentMethod}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Already Refunded</span>
            <span className="font-extrabold text-rose-600">
              ৳{(sale.refundedAmount || 0).toFixed(2)}
            </span>
          </div>
        </div>

        {/* Error Callout */}
        {error && (
          <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Quick Batch Select Buttons */}
        <div className="flex items-center justify-between pb-2">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            Select Products to Return
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSelectAll}
              className="px-2.5 py-1 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors"
            >
              Return All Items (Full Void)
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Scrollable Items List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {sale.items.map((item, idx) => {
            const pid = getProductId(item);
            const remaining = getRemainingQty(item);
            const currentReturnQty = returnQuantities[pid] || 0;
            const effectivePrice = Number((item.unitPrice * (1 - discountRatio)).toFixed(2));
            const lineRefund = Number((effectivePrice * currentReturnQty).toFixed(2));
            const isFullyReturned = remaining <= 0;

            return (
              <div
                key={idx}
                className={`p-3 rounded-xl border transition-all ${
                  currentReturnQty > 0
                    ? 'border-amber-300 bg-amber-50/40 shadow-xs'
                    : isFullyReturned
                    ? 'border-slate-200 bg-slate-50 opacity-60'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  {/* Product Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm truncate">
                        {item.name}
                      </span>
                      {isFullyReturned && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                          Already Returned
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-3 mt-0.5">
                      <span className="font-mono text-[11px] text-slate-400">SKU: {item.sku}</span>
                      <span>•</span>
                      <span>
                        Sold: <strong>{item.qty} {item.unit}</strong>
                      </span>
                      <span>•</span>
                      <span>
                        Returnable: <strong className={remaining > 0 ? 'text-emerald-700' : 'text-slate-400'}>
                          {remaining} {item.unit}
                        </strong>
                      </span>
                      {discountRatio > 0 && (
                        <>
                          <span>•</span>
                          <span className="text-emerald-700 text-[11px]">
                            Net: ৳{effectivePrice.toFixed(2)}/u
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Quantity Stepper & Line Refund */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 self-end sm:self-auto">
                    {!isFullyReturned ? (
                      <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                        <button
                          type="button"
                          disabled={currentReturnQty <= 0}
                          onClick={() => handleQtyChange(pid, currentReturnQty - 1, remaining)}
                          className="w-7 h-7 flex items-center justify-center bg-white rounded-lg shadow-xs text-slate-700 hover:bg-slate-200 disabled:opacity-30 disabled:hover:bg-white"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          step="any"
                          min="0"
                          max={remaining}
                          value={currentReturnQty === 0 ? '' : currentReturnQty}
                          placeholder="0"
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 0;
                            handleQtyChange(pid, val, remaining);
                          }}
                          className="w-14 text-center py-1 bg-white rounded-lg font-bold text-xs text-slate-900 border border-slate-200 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                        <button
                          type="button"
                          disabled={currentReturnQty >= remaining}
                          onClick={() => handleQtyChange(pid, currentReturnQty + 1, remaining)}
                          className="w-7 h-7 flex items-center justify-center bg-white rounded-lg shadow-xs text-slate-700 hover:bg-slate-200 disabled:opacity-30 disabled:hover:bg-white"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQtyChange(pid, remaining, remaining)}
                          className="px-2 py-1 text-[10px] font-bold text-amber-700 bg-amber-100/70 hover:bg-amber-200 rounded-md ml-1"
                          title="Return maximum available"
                        >
                          Max
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs font-bold text-slate-400">0 returnable</span>
                    )}

                    {/* Refund for this line */}
                    <div className="text-right w-24">
                      <span className="text-[10px] text-slate-400 block">Line Refund</span>
                      <span className={`font-extrabold text-sm ${currentReturnQty > 0 ? 'text-amber-700' : 'text-slate-400'}`}>
                        ৳{lineRefund.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Options & Reason Form */}
        <form onSubmit={handleSubmitReturn} className="pt-3 border-t border-slate-100 space-y-3 mt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Reason */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Reason for Return <span className="text-rose-500">*</span>
              </label>
              <select
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
              >
                {PRESET_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              {selectedReason === 'Other / Custom reason' && (
                <input
                  type="text"
                  required
                  placeholder="Type specific customer reason..."
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  className="w-full mt-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
                />
              )}
            </div>

            {/* Condition & Restock Options */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Item Condition & Inventory
              </label>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="condition"
                    value="resellable"
                    checked={condition === 'resellable'}
                    onChange={() => {
                      setCondition('resellable');
                      setRestockToInventory(true);
                    }}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Resellable (Good)</span>
                </label>
                <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="condition"
                    value="damaged"
                    checked={condition === 'damaged'}
                    onChange={() => {
                      setCondition('damaged');
                      setRestockToInventory(false);
                    }}
                    className="text-rose-600 focus:ring-rose-500"
                  />
                  <span>Damaged / Defective</span>
                </label>
              </div>

              {condition === 'resellable' && (
                <label className="flex items-center gap-2 text-xs text-slate-600 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={restockToInventory}
                    onChange={(e) => setRestockToInventory(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Restock quantity back to live inventory</span>
                </label>
              )}
            </div>
          </div>

          {/* Refund Payable Strip */}
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">
                Total Refund Payable to Customer
              </span>
              <span className="text-xl font-black text-amber-900">
                ৳{totalRefundAmount.toFixed(2)}
              </span>
              <span className="text-[11px] text-slate-500 ml-2">
                ({totalReturnedItemsCount} distinct item{totalReturnedItemsCount !== 1 ? 's' : ''} selected)
              </span>
            </div>

            <div className="text-right text-xs">
              <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200">
                {allRemainingFullyReturned && totalRefundAmount > 0
                  ? 'Full Invoice Void'
                  : 'Partial Return'}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={totalRefundAmount <= 0 || loading}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shadow-md shadow-amber-600/20 disabled:opacity-40 transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {loading
                  ? 'Processing Refund...'
                  : `Process Refund (৳${totalRefundAmount.toFixed(2)})`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

