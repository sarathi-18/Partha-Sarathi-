import { KpiSummary } from '../types/sales';
import { formatCurrency, formatNumber, formatPercent } from '../utils/biEngine';

interface KpiStripProps {
  kpis: KpiSummary;
  totalDatasetCount: number;
}

export function KpiStrip({ kpis, totalDatasetCount }: KpiStripProps) {
  const isFiltered = kpis.orderCount !== totalDatasetCount;

  return (
    <section
      aria-label="Key Performance Indicators"
      className="grid grid-cols-2 lg:grid-cols-5 gap-4"
    >
      {/* 1. Total Sales */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 tracking-tight">Total Sales</span>
          {kpis.yoySalesDeltaPct !== null && (
            <span
              className={`text-[11px] font-mono tabular-nums font-medium ${
                kpis.yoySalesDeltaPct >= 0 ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {kpis.yoySalesDeltaPct >= 0 ? '+' : ''}
              {kpis.yoySalesDeltaPct.toFixed(1)}% YoY
            </span>
          )}
        </div>
        <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 tracking-tight">
          {formatCurrency(kpis.totalSales)}
        </div>
        <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
          Avg order {formatCurrency(kpis.avgOrderValue)}
        </div>
      </div>

      {/* 2. Total Profit */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 tracking-tight">Total Profit</span>
          {kpis.yoyProfitDeltaPct !== null && (
            <span
              className={`text-[11px] font-mono tabular-nums font-medium ${
                kpis.yoyProfitDeltaPct >= 0 ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {kpis.yoyProfitDeltaPct >= 0 ? '+' : ''}
              {kpis.yoyProfitDeltaPct.toFixed(1)}% YoY
            </span>
          )}
        </div>
        <div
          className={`mt-2 text-2xl font-semibold font-mono tabular-nums tracking-tight ${
            kpis.totalProfit >= 0 ? 'text-teal-800' : 'text-red-700'
          }`}
        >
          {formatCurrency(kpis.totalProfit)}
        </div>
        <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
          Net across {formatNumber(kpis.orderCount)} orders
        </div>
      </div>

      {/* 3. Profit Margin */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 tracking-tight">Profit Margin</span>
          <span
            className={`text-[11px] font-medium ${
              kpis.profitMarginPct >= 10
                ? 'text-emerald-700'
                : kpis.profitMarginPct >= 0
                  ? 'text-amber-700'
                  : 'text-red-700'
            }`}
          >
            {kpis.profitMarginPct >= 10 ? 'Healthy' : kpis.profitMarginPct >= 0 ? 'Compressed' : 'Negative'}
          </span>
        </div>
        <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 tracking-tight">
          {formatPercent(kpis.profitMarginPct)}
        </div>
        <div className="mt-1.5 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-200 ${
              kpis.profitMarginPct >= 0 ? 'bg-teal-700' : 'bg-red-600'
            }`}
            style={{ width: `${Math.min(100, Math.max(0, Math.abs(kpis.profitMarginPct) * 3))}%` }}
          />
        </div>
      </div>

      {/* 4. Orders & Units */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 tracking-tight">Orders & Units</span>
          {isFiltered && (
            <span className="text-[11px] text-blue-700 font-mono tabular-nums">
              {((kpis.orderCount / Math.max(1, totalDatasetCount)) * 100).toFixed(0)}% of total
            </span>
          )}
        </div>
        <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 tracking-tight">
          {formatNumber(kpis.orderCount)}
        </div>
        <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
          {formatNumber(kpis.totalUnits)} units ·{' '}
          {kpis.orderCount > 0 ? (kpis.totalUnits / kpis.orderCount).toFixed(1) : '0.0'} units/order
        </div>
      </div>

      {/* 5. Discount & Loss Exposure */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between col-span-2 lg:col-span-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 tracking-tight">Avg Discount</span>
          <span
            className={`text-[11px] font-mono tabular-nums font-medium ${
              kpis.lossOrderCount > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {kpis.lossOrderCount} loss orders
          </span>
        </div>
        <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 tracking-tight">
          {formatPercent(kpis.avgDiscountPct)}
        </div>
        <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
          {kpis.lossOrderCount > 0
            ? `Loss impact ${formatCurrency(kpis.lossOrderValue)}`
            : 'Zero negative-margin orders'}
        </div>
      </div>
    </section>
  );
}
