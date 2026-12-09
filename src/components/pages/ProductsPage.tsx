import { useMemo } from 'react';
import { CrossFilter, SalesRecord, SlicerState } from '../../types/sales';
import {
  aggregateByDimension,
  formatCurrency,
  formatPercent,
  getRecordsForVisual,
} from '../../utils/biEngine';
import { DiscountScatterChart } from '../charts/DiscountScatterChart';
import { HorizontalBarVisual } from '../charts/HorizontalBarVisual';

interface ProductsPageProps {
  allRecords: SalesRecord[];
  filteredRecords: SalesRecord[];
  slicers: SlicerState;
  crossFilter: CrossFilter;
  onToggleCrossFilter: (cf: CrossFilter) => void;
  onSelectOrder: (order: SalesRecord) => void;
}

export function ProductsPage({
  allRecords,
  filteredRecords,
  slicers,
  crossFilter,
  onToggleCrossFilter,
  onSelectOrder,
}: ProductsPageProps) {
  const productRecords = useMemo(
    () => getRecordsForVisual(allRecords, slicers, crossFilter, ['product']),
    [allRecords, slicers, crossFilter]
  );

  const productBuckets = useMemo(
    () => aggregateByDimension(productRecords, 'product', 'sales'),
    [productRecords]
  );

  const discountRecords = useMemo(
    () => getRecordsForVisual(allRecords, slicers, crossFilter, ['discountTier']),
    [allRecords, slicers, crossFilter]
  );

  const discountTierBuckets = useMemo(
    () => aggregateByDimension(discountRecords, 'discountTier', 'natural'),
    [discountRecords]
  );

  const lossOrders = useMemo(
    () =>
      filteredRecords
        .filter((r) => r.profit < 0)
        .sort((a, b) => a.profit - b.profit),
    [filteredRecords]
  );

  const selectedProduct = crossFilter?.dimension === 'product' ? crossFilter.value : null;
  const selectedTier =
    crossFilter?.dimension === 'discountTier' ? crossFilter.value : null;

  return (
    <div className="space-y-4">
      {/* Row 1: Product Ranking Bar + Discount Scatter Plot */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-5">
          <HorizontalBarVisual
            title="Product Revenue &amp; Profit Ranking"
            subtitle="All active SKUs · Click any product to isolate"
            buckets={productBuckets}
            dimension="product"
            crossFilter={crossFilter}
            onToggleCrossFilter={onToggleCrossFilter}
            maxItems={16}
            accentColor="#0F766E"
          />
        </div>

        <div className="xl:col-span-7 space-y-4">
          <DiscountScatterChart
            records={discountRecords}
            crossFilter={crossFilter}
            onToggleCrossFilter={onToggleCrossFilter}
            onSelectOrder={onSelectOrder}
          />

          {/* Discount Tier Economics Summary Table */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Margin Erosion by Discount Tier
              </h3>
              <p className="text-xs text-slate-500">
                Click any tier row to cross-filter orders at that discount level
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 text-left font-semibold">Discount Tier</th>
                    <th className="py-2 px-2 text-right font-semibold">Orders</th>
                    <th className="py-2 px-2 text-right font-semibold">Sales</th>
                    <th className="py-2 px-2 text-right font-semibold">Profit</th>
                    <th className="py-2 px-2 text-right font-semibold">Avg Margin</th>
                    <th className="py-2 pl-2 text-right font-semibold">Loss Orders</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {discountTierBuckets.map((tier) => {
                    const isSelected = selectedTier === tier.key;
                    const isDimmed = selectedTier !== null && !isSelected;
                    return (
                      <tr
                        key={tier.key}
                        onClick={() =>
                          onToggleCrossFilter(
                            isSelected
                              ? null
                              : {
                                  dimension: 'discountTier',
                                  value: tier.key,
                                  label: `Discount: ${tier.label}`,
                                }
                          )
                        }
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-teal-50 font-semibold' : 'hover:bg-slate-50'
                        } ${isDimmed ? 'opacity-40' : 'opacity-100'}`}
                      >
                        <td className="py-2 pr-3 font-mono tabular-nums text-slate-900">
                          {tier.label}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-700">
                          {tier.orders}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-900">
                          {formatCurrency(tier.sales)}
                        </td>
                        <td
                          className={`py-2 px-2 text-right font-mono tabular-nums ${
                            tier.profit >= 0 ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {formatCurrency(tier.profit)}
                        </td>
                        <td
                          className={`py-2 px-2 text-right font-mono tabular-nums ${
                            tier.marginPct >= 10
                              ? 'text-emerald-700'
                              : tier.marginPct >= 0
                                ? 'text-amber-700'
                                : 'text-red-700'
                          }`}
                        >
                          {formatPercent(tier.marginPct)}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono tabular-nums">
                          {tier.lossCount > 0 ? (
                            <span className="text-red-700 font-medium">{tier.lossCount}</span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Complete SKU Profitability Matrix + Loss-Making Orders Watchlist */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-4">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-slate-900">Product Unit Scorecard</h3>
            <p className="text-xs text-slate-500">
              Complete SKU breakdown across active filters
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 text-left font-semibold">Product</th>
                  <th className="py-2 px-2 text-left font-semibold">Category</th>
                  <th className="py-2 px-2 text-right font-semibold">Units</th>
                  <th className="py-2 px-2 text-right font-semibold">Avg Disc</th>
                  <th className="py-2 px-2 text-right font-semibold">Sales</th>
                  <th className="py-2 px-2 text-right font-semibold">Profit</th>
                  <th className="py-2 pl-2 text-right font-semibold">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {productBuckets.map((p) => {
                  const isSelected = selectedProduct === p.key;
                  return (
                    <tr
                      key={p.key}
                      onClick={() =>
                        onToggleCrossFilter(
                          isSelected
                            ? null
                            : { dimension: 'product', value: p.key, label: `Product: ${p.label}` }
                        )
                      }
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-teal-50 font-semibold' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2 pr-3 font-medium text-slate-900">{p.label}</td>
                      <td className="py-2 px-2 text-slate-500">{p.parentCategory}</td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-700">
                        {p.units}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-600">
                        {formatPercent(p.avgDiscountPct)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-900">
                        {formatCurrency(p.sales)}
                      </td>
                      <td
                        className={`py-2 px-2 text-right font-mono tabular-nums ${
                          p.profit >= 0 ? 'text-teal-800' : 'text-red-700'
                        }`}
                      >
                        {formatCurrency(p.profit)}
                      </td>
                      <td
                        className={`py-2 pl-2 text-right font-mono tabular-nums ${
                          p.marginPct >= 10
                            ? 'text-emerald-700'
                            : p.marginPct >= 0
                              ? 'text-amber-700'
                              : 'text-red-700'
                        }`}
                      >
                        {formatPercent(p.marginPct)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Negative-Margin Orders Watchlist
              </h3>
              <p className="text-xs text-slate-500">
                Click any order to inspect discount and cost math
              </p>
            </div>
            <span className="font-mono tabular-nums text-xs font-semibold text-red-700">
              {lossOrders.length} orders
            </span>
          </div>

          {lossOrders.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No loss-making orders in the active selection.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
              <table className="w-full text-xs border-collapse">
                <thead className="sticky top-0 bg-white">
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-2 text-left font-semibold">Order</th>
                    <th className="py-2 px-2 text-left font-semibold">Product</th>
                    <th className="py-2 px-2 text-right font-semibold">Disc</th>
                    <th className="py-2 pl-2 text-right font-semibold">Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lossOrders.map((o) => (
                    <tr
                      key={o.orderId}
                      onClick={() => onSelectOrder(o)}
                      className="hover:bg-red-50/60 cursor-pointer transition-colors"
                    >
                      <td className="py-2 pr-2 font-mono tabular-nums font-medium text-slate-900">
                        {o.orderId}
                        <div className="text-[11px] font-sans font-normal text-slate-500">
                          {o.region} · {o.orderDate}
                        </div>
                      </td>
                      <td className="py-2 px-2 text-slate-800">{o.product}</td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-amber-700">
                        {Math.round(o.discount * 100)}%
                      </td>
                      <td className="py-2 pl-2 text-right font-mono tabular-nums font-semibold text-red-700">
                        {formatCurrency(o.profit, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
