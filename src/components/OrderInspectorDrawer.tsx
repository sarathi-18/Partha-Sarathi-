import { X } from 'lucide-react';
import { SalesRecord } from '../types/sales';
import { formatCurrency, formatPercent } from '../utils/biEngine';

interface OrderInspectorDrawerProps {
  order: SalesRecord | null;
  onClose: () => void;
}

export function OrderInspectorDrawer({ order, onClose }: OrderInspectorDrawerProps) {
  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/25"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Order ${order.orderId} Details`}
    >
      <div
        className="w-full max-w-md bg-white h-full border-l border-slate-200 shadow-xl flex flex-col overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 font-medium">Order Inspection</div>
            <h2 className="text-lg font-semibold font-mono tabular-nums text-slate-900">
              {order.orderId}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
            aria-label="Close order inspector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs">
          {/* Core Summary */}
          <div className="grid grid-cols-2 gap-3 pb-4 border-b border-slate-200">
            <div>
              <div className="text-slate-500">Order Date</div>
              <div className="mt-0.5 font-mono tabular-nums font-medium text-slate-900">
                {order.orderDate} ({order.quarter})
              </div>
            </div>
            <div>
              <div className="text-slate-500">Region &amp; Segment</div>
              <div className="mt-0.5 font-medium text-slate-900">
                {order.region} · {order.customerSegment}
              </div>
            </div>
            <div className="col-span-2">
              <div className="text-slate-500">Product Hierarchy</div>
              <div className="mt-0.5 font-medium text-slate-900">
                {order.category} / {order.subCategory} / {order.product}
              </div>
            </div>
          </div>

          {/* Pricing & Unit Economics */}
          <div>
            <h3 className="text-xs font-semibold text-slate-900 mb-3">
              Unit Economics &amp; Margin Breakdown
            </h3>
            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-600">Quantity Ordered</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {order.quantity} units
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-600">Unit List Price</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatCurrency(order.unitPrice, 2)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-600">Gross Subtotal</span>
                <span className="font-mono tabular-nums text-slate-800">
                  {formatCurrency(order.grossAmount, 2)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-600">
                  Applied Discount ({Math.round(order.discount * 100)}%)
                </span>
                <span className="font-mono tabular-nums text-amber-700">
                  -{formatCurrency(order.discountAmount, 2)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50 font-semibold">
                <span className="text-slate-900">Net Sales Revenue</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatCurrency(order.sales, 2)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-slate-600">Implied Cost &amp; Fulfillment</span>
                <span className="font-mono tabular-nums text-slate-700">
                  {formatCurrency(order.impliedCost, 2)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-3 bg-slate-50 font-semibold">
                <span className="text-slate-900">Net Profit &amp; Margin</span>
                <span
                  className={`font-mono tabular-nums ${
                    order.profit >= 0 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {formatCurrency(order.profit, 2)} ({formatPercent(order.marginPct)})
                </span>
              </div>
            </div>
          </div>

          {order.profit < 0 && (
            <div className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-red-900">
              <div className="font-semibold mb-1">Margin Erosion Alert</div>
              <p className="text-red-800 leading-relaxed">
                This order generated a net loss of{' '}
                <span className="font-mono tabular-nums font-semibold">
                  {formatCurrency(order.profit, 2)}
                </span>{' '}
                after a{' '}
                <span className="font-mono tabular-nums font-semibold">
                  {Math.round(order.discount * 100)}%
                </span>{' '}
                discount reduced realized revenue below unit cost.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
