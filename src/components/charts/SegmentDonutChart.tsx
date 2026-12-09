import { useState } from 'react';
import { CrossFilter, DimensionBucket } from '../../types/sales';
import { formatCompactCurrency, formatCurrency, formatPercent } from '../../utils/biEngine';

interface SegmentDonutChartProps {
  buckets: DimensionBucket[];
  crossFilter: CrossFilter;
  onToggleCrossFilter: (cf: CrossFilter) => void;
}

const SEGMENT_COLORS: Record<string, string> = {
  Consumer: '#0F766E',
  Corporate: '#1D4ED8',
  'Home Office': '#D97706',
};

const FALLBACK_COLORS = ['#0F766E', '#1D4ED8', '#D97706', '#475569', '#0369A1'];

export function SegmentDonutChart({
  buckets,
  crossFilter,
  onToggleCrossFilter,
}: SegmentDonutChartProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const totalSales = buckets.reduce((sum, b) => sum + Math.max(0, b.sales), 0);
  const selectedKey =
    crossFilter?.dimension === 'customerSegment' ? crossFilter.value : null;

  const size = 168;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 62;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;

  let cumulativeFraction = 0;
  const slices = buckets.map((bucket, idx) => {
    const fraction = totalSales > 0 ? Math.max(0, bucket.sales) / totalSales : 0;
    const dashLength = fraction * circumference;
    const dashOffset = -cumulativeFraction * circumference;
    cumulativeFraction += fraction;

    return {
      bucket,
      fraction,
      dashLength,
      dashOffset,
      color: SEGMENT_COLORS[bucket.key] || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
    };
  });

  const focusBucket =
    buckets.find((b) => b.key === (hoveredKey || selectedKey)) || null;

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col">
      <div className="mb-3">
        <h3 className="text-sm font-semibold text-slate-900">Customer Segment Share</h3>
        <p className="text-xs text-slate-500">Click slice or row to cross-filter</p>
      </div>

      {buckets.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500">
          No segment data available.
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-5 my-auto">
          <div className="relative shrink-0">
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
              <circle
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke="#F1F5F9"
                strokeWidth={strokeWidth}
              />
              {slices.map((s) => {
                const isSelected = selectedKey === s.bucket.key;
                const isDimmed = selectedKey !== null && !isSelected;
                const isHovered = hoveredKey === s.bucket.key;
                return (
                  <circle
                    key={s.bucket.key}
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={isHovered || isSelected ? strokeWidth + 3 : strokeWidth}
                    strokeDasharray={`${s.dashLength} ${circumference}`}
                    strokeDashoffset={s.dashOffset}
                    transform={`rotate(-90 ${cx} ${cy})`}
                    opacity={isDimmed ? 0.25 : 1}
                    className="cursor-pointer transition-all duration-150"
                    onMouseEnter={() => setHoveredKey(s.bucket.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                    onClick={() =>
                      onToggleCrossFilter(
                        isSelected
                          ? null
                          : {
                              dimension: 'customerSegment',
                              value: s.bucket.key,
                              label: `Segment: ${s.bucket.label}`,
                            }
                      )
                    }
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
              <span className="text-[11px] text-slate-500 truncate max-w-[92px]">
                {focusBucket ? focusBucket.label : 'All Segments'}
              </span>
              <span className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                {formatCompactCurrency(focusBucket ? focusBucket.sales : totalSales)}
              </span>
              {focusBucket && (
                <span className="text-[10px] font-mono tabular-nums text-teal-700">
                  {formatPercent(focusBucket.shareOfSalesPct)}
                </span>
              )}
            </div>
          </div>

          <div className="w-full space-y-1.5">
            {slices.map((s) => {
              const isSelected = selectedKey === s.bucket.key;
              const isDimmed = selectedKey !== null && !isSelected;
              return (
                <button
                  key={s.bucket.key}
                  type="button"
                  onMouseEnter={() => setHoveredKey(s.bucket.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onClick={() =>
                    onToggleCrossFilter(
                      isSelected
                        ? null
                        : {
                            dimension: 'customerSegment',
                            value: s.bucket.key,
                            label: `Segment: ${s.bucket.label}`,
                          }
                    )
                  }
                  className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded border text-xs transition-all cursor-pointer ${
                    isSelected
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-transparent hover:bg-slate-50'
                  } ${isDimmed ? 'opacity-35' : 'opacity-100'}`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="font-medium text-slate-800 truncate">{s.bucket.label}</span>
                  </span>
                  <span className="font-mono tabular-nums text-slate-700 shrink-0">
                    {formatCurrency(s.bucket.sales)} ·{' '}
                    <span className="text-slate-500">{formatPercent(s.bucket.shareOfSalesPct)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
