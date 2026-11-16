import React from 'react';
import { SaleDto } from '@shopsphere/shared';
import { Printer, CheckCircle2, ArrowRight, X, Store } from 'lucide-react';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useLanguage } from '../context/LanguageContext';

interface PrintReceiptModalProps {
  sale: SaleDto;
  onClose: () => void;
  onNewSale: () => void;
}

export const PrintReceiptModal: React.FC<PrintReceiptModalProps> = ({
  sale,
  onClose,
  onNewSale,
}) => {
  const { settings } = useStoreSettings();
  const { t, formatCurrency, formatNumber } = useLanguage();
  const handlePrint = () => {
    window.print();
  };

  const cashierName =
    typeof sale.salesman === 'object' && sale.salesman !== null
      ? (sale.salesman as any).name
      : 'Counter Cashier';

  const formattedDate = new Date(sale.createdAt).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const formattedTime = new Date(sale.createdAt).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden my-6">
        {/* Top Modal Header */}
        <div className="p-4 bg-emerald-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            <h3 className="font-extrabold text-sm sm:text-base tracking-tight">
              Sale Completed Successfully
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-lg"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Change Due Callout */}
        <div className="p-4 bg-emerald-50 border-b border-emerald-100 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block">
              Change Due to Customer
            </span>
            <span className="text-2xl font-black text-emerald-800">
              ৳{sale.changeAmount.toFixed(2)}
            </span>
          </div>
          <div className="text-right text-xs text-slate-500">
            <div>Paid: <strong className="text-slate-800">৳{sale.paidAmount.toFixed(2)}</strong></div>
            <div>Total: <strong className="text-slate-800">৳{sale.total.toFixed(2)}</strong></div>
          </div>
        </div>

        {/* Printable Thermal Receipt Container */}
        <div className="p-4 sm:p-6 max-h-[60vh] overflow-y-auto bg-slate-100 flex flex-col items-center">
          <div
            id="printable-receipt"
            className="w-full max-w-[340px] shrink-0 h-auto bg-white p-5 rounded-2xl border-2 border-dashed border-slate-300 shadow-md font-mono text-xs text-slate-900 transition-all"
          >
            {/* SuperShop Header */}
            <div className="text-center pb-3 border-b border-dashed border-slate-300">
              <div className="flex items-center justify-center gap-1.5 font-sans font-black text-base text-slate-900 tracking-tight">
                {settings.logoUrl ? (
                  <img src={settings.logoUrl} alt={settings.shopName} className="w-6 h-6 object-contain rounded shrink-0" />
                ) : (
                  <Store className="w-4 h-4 text-emerald-600" />
                )}
                <span>{settings.shopName || 'ShopSphere SuperShop'}</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {settings.tagline || 'Physical Retail & Departmental Store'}
              </p>
              <p className="text-[10px] text-slate-500">
                {settings.address || 'Plot 12, Main Road, Mirpur-10, Dhaka'}
              </p>
              <p className="text-[10px] text-slate-500">
                Hotline: {settings.phone || '+880 1700-000000'}
              </p>

              {sale.status === 'voided' && (
                <div className="my-1.5 p-1 text-center bg-rose-50 border border-rose-300 text-rose-700 font-black text-[11px] uppercase tracking-widest rounded">
                  {t.receipt.voidedLabel}
                </div>
              )}
              {sale.status === 'partially_returned' && (
                <div className="my-1.5 p-1 text-center bg-amber-50 border border-amber-300 text-amber-800 font-black text-[10px] uppercase tracking-wider rounded">
                  {t.receipt.partiallyReturnedLabel}
                </div>
              )}
            </div>

            {/* Receipt Metadata */}
            <div className="py-2.5 border-b border-dashed border-slate-300 text-[11px] space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">{t.receipt.invoice}:</span>
                <span className="font-bold">{sale.invoiceNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t.receipt.dateTime}:</span>
                <span>{formattedDate}, {formattedTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t.receipt.servedBy}:</span>
                <span className="font-semibold">{cashierName}</span>
              </div>
              {sale.customerName && (
                <div className="flex justify-between">
                  <span className="text-slate-500">{t.receipt.customer}:</span>
                  <span className="font-bold text-slate-800">{sale.customerName}</span>
                </div>
              )}
              {sale.customerPhone && (
                <div className="flex justify-between">
                  <span className="text-slate-500">{t.common.phone}:</span>
                  <span className="font-semibold text-slate-800">{sale.customerPhone}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">{t.pos.paymentMethod}:</span>
                <span className="uppercase font-bold text-emerald-700">{sale.paymentMethod}</span>
              </div>
            </div>

            {/* Itemized Products Table */}
            <div className="py-2.5 border-b border-dashed border-slate-300">
              <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase mb-1.5">
                <span>Item</span>
                <span>Total</span>
              </div>
              <div className="space-y-2">
                {sale.items.map((item, index) => (
                  <div key={index} className="text-[11px]">
                    <div className="font-bold text-slate-800 break-words flex items-center justify-between">
                      <span>{item.name}</span>
                      {item.returnedQty && item.returnedQty > 0 ? (
                        <span className="text-[9px] font-bold text-rose-600">
                          (Ret: {item.returnedQty} {item.unit})
                        </span>
                      ) : null}
                    </div>
                    <div className="flex justify-between text-slate-500 text-[10px] pl-1 pt-0.5">
                      <span>
                        {item.qty} {item.unit} x ৳{item.unitPrice.toFixed(2)}
                      </span>
                      <span className="font-bold text-slate-900">
                        ৳{item.subtotal.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bill Summary */}
            <div className="py-2.5 border-b border-dashed border-slate-300 text-xs space-y-1.5 font-bold">
              <div className="flex justify-between font-normal text-slate-600">
                <span>{t.receipt.subtotal}:</span>
                <span>{formatCurrency(sale.subtotal)}</span>
              </div>
              {sale.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>
                    {t.receipt.discount} {sale.discountType === 'percent' && sale.discountValue ? `(${sale.discountValue}%)` : ''}:
                  </span>
                  <span>-{formatCurrency(sale.discount)}</span>
                </div>
              )}
              {sale.pointsDiscount && sale.pointsDiscount > 0 ? (
                <div className="flex justify-between text-purple-700 font-bold">
                  <span>
                    {t.receipt.pointsDiscount} ({sale.pointsRedeemed || sale.pointsDiscount} pts):
                  </span>
                  <span>-{formatCurrency(sale.pointsDiscount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-sm font-black pt-1.5 border-t border-slate-200 text-slate-900">
                <span>{t.receipt.total}:</span>
                <span>{formatCurrency(sale.total)}</span>
              </div>
              {sale.refundedAmount && sale.refundedAmount > 0 ? (
                <div className="flex justify-between text-rose-600 font-bold">
                  <span>Refunded:</span>
                  <span>-{formatCurrency(sale.refundedAmount)}</span>
                </div>
              ) : null}
              {sale.refundedAmount && sale.refundedAmount > 0 ? (
                <div className="flex justify-between text-emerald-800 font-black border-t border-dashed border-slate-200 pt-1">
                  <span>{t.receipt.netPayable}:</span>
                  <span>{formatCurrency(sale.total - sale.refundedAmount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between font-normal text-slate-600 pt-1">
                <span>{t.receipt.paid} ({sale.paymentMethod}):</span>
                <span>{formatCurrency(sale.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-emerald-800 font-extrabold">
                <span>{t.receipt.change}:</span>
                <span>{formatCurrency(sale.changeAmount)}</span>
              </div>
            </div>

            {/* Loyalty Points Receipt Box */}
            {Boolean(sale.customerPhone || (sale.pointsEarned && sale.pointsEarned > 0) || sale.customerPointsBalance !== undefined) && (
              <div className="py-2.5 border-b border-dashed border-slate-300 text-[11px] space-y-1 bg-slate-50/80 p-2.5 rounded-xl my-2">
                <div className="font-extrabold text-center text-slate-800 text-[10px] tracking-wider uppercase">
                  ★ {t.receipt.loyaltyPointsSummary} ★
                </div>
                {Boolean(sale.pointsEarned && sale.pointsEarned > 0) && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>{t.receipt.pointsEarned}:</span>
                    <span className="font-extrabold">+{formatNumber(sale.pointsEarned || 0)} pts</span>
                  </div>
                )}
                {Boolean(sale.pointsRedeemed && sale.pointsRedeemed > 0) && (
                  <div className="flex justify-between text-purple-700 font-semibold">
                    <span>{t.receipt.pointsRedeemed}:</span>
                    <span className="font-extrabold">-{formatNumber(sale.pointsRedeemed || 0)} pts</span>
                  </div>
                )}
                {sale.customerPointsBalance !== undefined && (
                  <div className="flex justify-between text-slate-900 font-black border-t border-dashed border-slate-300 pt-1 mt-1">
                    <span>{t.receipt.pointsBalance}:</span>
                    <span>{formatNumber(sale.customerPointsBalance || 0)} pts</span>
                  </div>
                )}
              </div>
            )}

            {/* Receipt Footer */}
            <div className="text-center pt-3 text-[10px] text-slate-500 space-y-1">
              <p className="font-bold text-slate-700">
                {settings.receiptFooter || `Thank you for shopping at ${settings.shopName || 'ShopSphere'}!`}
              </p>
              <p>{t.receipt.returnPolicy}</p>
              <div className="pt-1.5 font-mono tracking-widest text-[9px] text-slate-400">
                * {sale.invoiceNo} *
              </div>
            </div>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="p-4 bg-white border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm shadow-sm transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>{t.receipt.printThermal}</span>
          </button>

          <button
            type="button"
            onClick={onNewSale}
            className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm shadow-md shadow-emerald-600/20 transition-all"
          >
            <span>{t.receipt.newSale}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

