import { useState } from 'react';
import { CrossFilter, CrossFilterDimension, DimensionBucket } from '../../types/sales';
import { formatCompactCurrency, formatCurrency, formatPercent } from '../../utils/biEngine';

interface HorizontalBarVisualProps {
  title: string;
  subtitle?: string;
  buckets: DimensionBucket[];
  dimension: CrossFilterDimension;
  crossFilter: CrossFilter;
  onToggleCrossFilter: (cf: CrossFilter) => void;
  allowMetricSwitch?: boolean;
  defaultMetric?: 'sales' | 'profit';
  accentColor?: string;
  maxItems?: number;
}

export function HorizontalBarVisual({
  title,
  subtitle,
  buckets,
  dimension,
  crossFilter,
  onToggleCrossFilter,
  allowMetricSwitch = true,
  defaultMetric = 'sales',
  accentColor = '#0F766E',
  maxItems = 10,
}: HorizontalBarVisualProps) {
  const [metric, setMetric] = useState<'sales' | 'profit'>(defaultMetric);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const visibleBuckets = buckets.slice(0, maxItems);
  const maxVal = Math.max(
    1,
    ...visibleBuckets.map((b) => Math.abs(metric === 'sales' ? b.sales : b.profit))
  );

  const selectedValue = crossFilter?.dimension === dimension ? crossFilter.value : null;

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900 truncate">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 truncate">{subtitle}</p>}
        </div>

        {allowMetricSwitch && (
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md shrink-0">
            <button
              type="button"
              onClick={() => setMetric('sales')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                metric === 'sales'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sales
            </button>
            <button
              type="button"
              onClick={() => setMetric('profit')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                metric === 'profit'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Profit
            </button>
          </div>
        )}
      </div>

      {visibleBuckets.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500">
          No records match current filters.
        </div>
      ) : (
        <div className="space-y-2 relative">
          {visibleBuckets.map((bucket) => {
            const rawVal = metric === 'sales' ? bucket.sales : bucket.profit;
            const widthPct = Math.max(2, (Math.abs(rawVal) / maxVal) * 100);
            const isSelected = selectedValue === bucket.key;
            const isDimmed = selectedValue !== null && !isSelected;
            const isHovered = hoveredKey === bucket.key;

            const barColor =
              rawVal < 0
                ? '#DC2626'
                : metric === 'profit'
                  ? '#1D4ED8'
                  : accentColor;

            return (
              <button
                key={bucket.key}
                type="button"
                onMouseEnter={() => setHoveredKey(bucket.key)}
                onMouseLeave={() => setHoveredKey(null)}
                onClick={() =>
                  onToggleCrossFilter(
                    isSelected
                      ? null
                      : {
                          dimension,
                          value: bucket.key,
                          label: bucket.label,
                        }
                  )
                }
                className={`w-full text-left group rounded-md px-2 py-1.5 transition-all cursor-pointer border ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-transparent hover:bg-slate-50'
                } ${isDimmed ? 'opacity-35' : 'opacity-100'}`}
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-1">
                  <span className="font-medium text-slate-800 truncate flex items-center gap-1.5">
                    <span className="truncate">{bucket.label}</span>
                    {bucket.parentCategory && (
                      <span className="text-[11px] font-normal text-slate-400 shrink-0">
                        · {bucket.parentCategory}
                      </span>
                    )}
                  </span>
                  <span className="font-mono tabular-nums text-slate-900 shrink-0">
                    {formatCompactCurrency(rawVal)}{' '}
                    <span
                      className={`text-[11px] ${
                        bucket.marginPct >= 10
                          ? 'text-emerald-700'
                          : bucket.marginPct >= 0
                            ? 'text-slate-500'
                            : 'text-red-700'
                      }`}
                    >
                      ({formatPercent(bucket.marginPct)})
                    </span>
                  </span>
                </div>

                <div className="w-full h-2 bg-slate-100 rounded-xs overflow-hidden">
                  <div
                    className="h-full rounded-xs transition-all duration-150"
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>

                {isHovered && (
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                    <span>
                      Sales {formatCurrency(bucket.sales)} · Profit {formatCurrency(bucket.profit)}
                    </span>
                    <span>
                      {bucket.orders} orders · {bucket.units} units
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
