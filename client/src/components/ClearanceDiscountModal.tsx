import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Flame, Percent, DollarSign, AlertTriangle, Clock, X, Check, ArrowRight } from 'lucide-react';

interface ClearanceDiscountModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: any | null; // ProductDto or ExpiryAlertItemDto
  onSuccess: (updated: any) => void;
}

export const ClearanceDiscountModal: React.FC<ClearanceDiscountModalProps> = ({
  isOpen,
  onClose,
  product,
  onSuccess,
}) => {
  const { toast } = useToast();
  const { t, formatCurrency, formatNumber } = useLanguage();
  const { isOwner } = useAuth();

  const [isClearance, setIsClearance] = useState<boolean>(true);
  const [discountPercent, setDiscountPercent] = useState<string>('20');
  const [clearancePrice, setClearancePrice] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    if (product) {
      setIsClearance(product.isClearance !== false);
      const regularPrice = product.sellingPrice || 0;

      if (product.clearanceDiscountPercent) {
        setDiscountPercent(String(product.clearanceDiscountPercent));
        const calcPrice = Number((regularPrice * (1 - product.clearanceDiscountPercent / 100)).toFixed(2));
        setClearancePrice(String(calcPrice));
      } else if (product.clearancePrice) {
        setClearancePrice(String(product.clearancePrice));
        const calcPercent = regularPrice > 0 ? Number((((regularPrice - product.clearancePrice) / regularPrice) * 100).toFixed(1)) : 0;
        setDiscountPercent(String(calcPercent));
      } else {
        // Default 20%
        setDiscountPercent('20');
        const calcPrice = Number((regularPrice * 0.8).toFixed(2));
        setClearancePrice(String(calcPrice));
      }

      setReason(product.clearanceReason || (product.daysRemaining !== undefined && product.daysRemaining <= 7 ? '7 Days Near Expiry Clearance' : 'Expiry Clearance Sale'));
    }
  }, [product]);

  if (!isOpen || !product) return null;

  const regularPrice = Number(product.sellingPrice) || 0;
  const numClearancePrice = Number(clearancePrice) || 0;
  const numPercent = Number(discountPercent) || 0;
  const purchasePrice = Number(product.purchasePrice) || 0;

  // Real-time recalculation handlers
  const handlePercentChange = (val: string) => {
    setDiscountPercent(val);
    const p = parseFloat(val);
    if (!isNaN(p) && p >= 0 && p <= 100 && regularPrice > 0) {
      const calcPrice = Number((regularPrice * (1 - p / 100)).toFixed(2));
      setClearancePrice(String(calcPrice));
    }
  };

  const handlePriceChange = (val: string) => {
    setClearancePrice(val);
    const pr = parseFloat(val);
    if (!isNaN(pr) && pr >= 0 && regularPrice > 0) {
      const calcPct = Number((((regularPrice - pr) / regularPrice) * 100).toFixed(1));
      setDiscountPercent(String(Math.max(0, calcPct)));
    }
  };

  const handlePresetPercent = (pct: number) => {
    setDiscountPercent(String(pct));
    const calcPrice = Number((regularPrice * (1 - pct / 100)).toFixed(2));
    setClearancePrice(String(calcPrice));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        isClearance,
        clearanceDiscountPercent: isClearance ? numPercent : undefined,
        clearancePrice: isClearance ? numClearancePrice : undefined,
        clearanceReason: isClearance ? (reason || 'Clearance Sale') : undefined,
      };

      const res = await api.patch(`/products/${product._id}/clearance`, payload);
      toast.success(isClearance ? t.expiry.applyClearanceSuccess : t.expiry.removeClearanceSuccess);
      onSuccess(res.data.data);
      onClose();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to update clearance discount');
    } finally {
      setSaving(false);
    }
  };

  const daysRemaining = product.daysRemaining !== undefined ? product.daysRemaining : (product.expDate ? Math.ceil((new Date(product.expDate).getTime() - new Date().setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24)) : null);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4.5 bg-linear-to-r from-amber-500 via-orange-500 to-rose-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/20 rounded-xl backdrop-blur-md">
              <Flame className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div>
              <h3 className="font-bold text-base tracking-tight">
                {product.isClearance ? t.expiry.editClearance : t.expiry.setClearance}
              </h3>
              <p className="text-white/80 text-xs">
                {product.name} (SKU: {product.sku})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Product Expiry Summary Strip */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">Stock:</span>
            <span className="font-bold text-slate-800 bg-white px-2 py-0.5 rounded-md border border-slate-200">
              {product.stock} {product.unit}
            </span>
          </div>

          {daysRemaining !== null && (
            <div className="flex items-center gap-1.5 font-semibold">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {daysRemaining < 0 ? (
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-bold">
                  {t.expiry.expiredBadge} ({Math.abs(daysRemaining)} {t.expiry.daysAgo})
                </span>
              ) : daysRemaining <= 7 ? (
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-bold">
                  ⚠️ {daysRemaining} {t.expiry.daysLeft}
                </span>
              ) : daysRemaining <= 15 ? (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                  ⏳ {daysRemaining} {t.expiry.daysLeft}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[11px] font-bold">
                  🗓️ {daysRemaining} {t.expiry.daysLeft}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Active Toggle */}
          <div className="flex items-center justify-between p-3.5 bg-amber-50/60 rounded-xl border border-amber-200/80">
            <div className="flex items-center gap-2.5">
              <Flame className="w-4 h-4 text-amber-600" />
              <label htmlFor="clearanceToggle" className="text-xs font-bold text-slate-800 cursor-pointer">
                {t.expiry.enableClearanceCheckbox}
              </label>
            </div>
            <input
              id="clearanceToggle"
              type="checkbox"
              checked={isClearance}
              onChange={(e) => setIsClearance(e.target.checked)}
              className="w-4 h-4 text-amber-600 rounded-sm border-slate-300 focus:ring-amber-500 cursor-pointer"
            />
          </div>

          {isClearance && (
            <>
              {/* Quick Preset Buttons */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">
                  Quick Discount Presets:
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {[10, 20, 30, 50, 70].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => handlePresetPercent(pct)}
                      className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${
                        numPercent === pct
                          ? 'bg-amber-600 text-white shadow-sm ring-2 ring-amber-300'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Calculation Fields */}
              <div className="grid grid-cols-2 gap-4">
                {/* Discount % */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {t.expiry.clearanceDiscountPercent}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={discountPercent}
                      onChange={(e) => handlePercentChange(e.target.value)}
                      placeholder="20"
                      className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-amber-500 focus:bg-white outline-hidden"
                      required
                    />
                    <Percent className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Clearance Price */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {t.expiry.clearancePrice}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={clearancePrice}
                      onChange={(e) => handlePriceChange(e.target.value)}
                      placeholder="80.00"
                      className="w-full pl-7 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-emerald-700 focus:ring-2 focus:ring-amber-500 focus:bg-white outline-hidden"
                      required
                    />
                    <span className="text-slate-400 font-bold absolute left-2.5 top-1/2 -translate-y-1/2 text-xs">৳</span>
                  </div>
                </div>
              </div>

              {/* Comparison & Profit Margin Indicator */}
              <div className="p-3 bg-linear-to-r from-slate-50 to-slate-100/80 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] font-semibold uppercase tracking-wider">Regular Price</span>
                  <span className="text-slate-500 line-through font-bold">৳{formatNumber(regularPrice.toFixed(2))}</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <div>
                  <span className="text-amber-700 block text-[10px] font-bold uppercase tracking-wider">Clearance Price</span>
                  <span className="text-emerald-700 font-black text-sm">৳{formatNumber(numClearancePrice.toFixed(2))}</span>
                </div>
                {isOwner && purchasePrice > 0 && (
                  <div className="text-right pl-3 border-l border-slate-200">
                    <span className="text-slate-400 block text-[10px] font-semibold uppercase tracking-wider">Purchase Cost</span>
                    <span className={`font-bold ${numClearancePrice >= purchasePrice ? 'text-emerald-600' : 'text-rose-600'}`}>
                      ৳{formatNumber(purchasePrice.toFixed(2))}
                      <span className="text-[10px] block font-medium">
                        {numClearancePrice >= purchasePrice
                          ? `(+৳${formatNumber((numClearancePrice - purchasePrice).toFixed(1))} profit)`
                          : `(-৳${formatNumber((purchasePrice - numClearancePrice).toFixed(1))} loss)`}
                      </span>
                    </span>
                  </div>
                )}
              </div>

              {/* Promotion Reason / Note */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.expiry.clearanceReason}
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. 7 Days Expiry Clearance / Special Offer"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-amber-500 focus:bg-white outline-hidden"
                />
              </div>
            </>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-linear-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white shadow-md shadow-amber-600/20 flex items-center gap-1.5 disabled:opacity-50 transition-all"
            >
              {saving ? (
                <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              <span>{isClearance ? t.expiry.setClearance : t.expiry.removeClearance}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
