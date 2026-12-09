import { useMemo, useState } from 'react';
import { CrossFilter, SalesRecord } from '../../types/sales';
import { formatCurrency, formatPercent } from '../../utils/biEngine';

interface DiscountScatterChartProps {
  records: SalesRecord[];
  crossFilter: CrossFilter;
  onToggleCrossFilter: (cf: CrossFilter) => void;
  onSelectOrder: (order: SalesRecord) => void;
}

export function DiscountScatterChart({
  records,
  crossFilter,
  onToggleCrossFilter,
  onSelectOrder,
}: DiscountScatterChartProps) {
  const [hoveredOrder, setHoveredOrder] = useState<SalesRecord | null>(null);

  const width = 620;
  const height = 280;
  const margin = { top: 18, right: 24, bottom: 40, left: 52 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;

  const { minMargin, maxMargin } = useMemo(() => {
    if (records.length === 0) return { minMargin: -10, maxMargin: 40 };
    let minM = 0;
    let maxM = 30;
    for (const r of records) {
      if (r.marginPct < minM) minM = r.marginPct;
      if (r.marginPct > maxM) maxM = r.marginPct;
    }
    return {
      minMargin: Math.floor(minM - 3),
      maxMargin: Math.ceil(maxM + 3),
    };
  }, [records]);

  const maxDiscount = Math.max(0.22, ...records.map((r) => r.discount + 0.02));
  const marginRange = Math.max(1, maxMargin - minMargin);

  const getX = (discount: number, seed: number) => {
    const jitter = ((seed % 11) - 5) * 0.0014;
    const clamped = Math.max(0, discount + jitter);
    return (clamped / maxDiscount) * plotW;
  };
  const getY = (marginPct: number) =>
    plotH - ((marginPct - minMargin) / marginRange) * plotH;

  const zeroY = getY(0);
  const selectedTier =
    crossFilter?.dimension === 'discountTier' ? crossFilter.value : null;

  const yTicks = [minMargin, 0, Math.round(maxMargin / 2), maxMargin].filter(
    (v, i, arr) => arr.indexOf(v) === i
  );
  const xTicks = [0, 0.05, 0.1, 0.15, 0.2].filter((t) => t <= maxDiscount);

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Discount Rate vs. Profit Margin
          </h3>
          <p className="text-xs text-slate-500">
            Each point is an order · Click a dot to inspect order math or filter discount tier
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            Profitable
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
            Loss (&lt; 0%)
          </span>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="h-[280px] flex items-center justify-center text-xs text-slate-500">
          No orders to plot.
        </div>
      ) : (
        <div className="relative w-full">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
            <g transform={`translate(${margin.left}, ${margin.top})`}>
              {/* Horizontal Grid */}
              {yTicks.map((tick) => {
                const y = getY(tick);
                const isZero = tick === 0;
                return (
                  <g key={tick}>
                    <line
                      x1={0}
                      y1={y}
                      x2={plotW}
                      y2={y}
                      stroke={isZero ? '#DC2626' : '#E2E8F0'}
                      strokeWidth={isZero ? 1.25 : 1}
                      strokeDasharray={isZero ? '4 3' : '2 3'}
                    />
                    <text
                      x={-8}
                      y={y + 3}
                      textAnchor="end"
                      className={`text-[10px] font-mono tabular-nums ${
                        isZero ? 'fill-red-700 font-semibold' : 'fill-slate-500'
                      }`}
                    >
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {/* X Axis Discount Ticks */}
              {xTicks.map((tick) => {
                const x = (tick / maxDiscount) * plotW;
                return (
                  <g key={tick}>
                    <line x1={x} y1={0} x2={x} y2={plotH} stroke="#F1F5F9" />
                    <text
                      x={x}
                      y={plotH + 16}
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px] font-mono tabular-nums"
                    >
                      {Math.round(tick * 100)}%
                    </text>
                  </g>
                );
              })}

              <text
                x={plotW / 2}
                y={plotH + 33}
                textAnchor="middle"
                className="fill-slate-500 text-[10px]"
              >
                Applied Discount Rate
              </text>

              {/* Break-even label */}
              {zeroY >= 10 && zeroY <= plotH - 8 && (
                <text
                  x={plotW - 4}
                  y={zeroY - 5}
                  textAnchor="end"
                  className="fill-red-700 text-[10px] font-medium"
                >
                  0% Break-Even
                </text>
              )}

              {/* Scatter Points */}
              {records.map((r, idx) => {
                const cx = getX(r.discount, idx);
                const cy = getY(r.marginPct);
                const isSelected = selectedTier === r.discountTier;
                const isDimmed = selectedTier !== null && !isSelected;
                const isLoss = r.profit < 0;
                const isHovered = hoveredOrder?.orderId === r.orderId;

                return (
                  <circle
                    key={r.orderId}
                    cx={cx}
                    cy={cy}
                    r={isHovered ? 6 : isLoss ? 4.2 : 3.4}
                    fill={isLoss ? '#DC2626' : '#16A34A'}
                    fillOpacity={isDimmed ? 0.15 : isLoss ? 0.85 : 0.6}
                    stroke={isHovered ? '#0F172A' : '#FFFFFF'}
                    strokeWidth={isHovered ? 1.5 : 0.7}
                    className="cursor-pointer transition-all duration-100"
                    onMouseEnter={() => setHoveredOrder(r)}
                    onMouseLeave={() => setHoveredOrder(null)}
                    onClick={() => onSelectOrder(r)}
                    onDoubleClick={() =>
                      onToggleCrossFilter(
                        isSelected
                          ? null
                          : {
                              dimension: 'discountTier',
                              value: r.discountTier,
                              label: `Discount: ${r.discountTier}`,
                            }
                      )
                    }
                  />
                );
              })}
            </g>
          </svg>

          {hoveredOrder && (
            <div className="pointer-events-none absolute top-2 right-2 z-20 bg-slate-900 text-white rounded-md px-3 py-2 text-xs shadow-md border border-slate-700 min-w-[205px]">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-mono font-semibold">{hoveredOrder.orderId}</span>
                <span className="text-slate-400">{hoveredOrder.region}</span>
              </div>
              <div className="text-slate-200 font-medium truncate mb-1">
                {hoveredOrder.product}
              </div>
              <div className="flex justify-between gap-3 font-mono tabular-nums">
                <span className="text-slate-400">Discount</span>
                <span>{Math.round(hoveredOrder.discount * 100)}%</span>
              </div>
              <div className="flex justify-between gap-3 font-mono tabular-nums">
                <span className="text-slate-400">Sales</span>
                <span>{formatCurrency(hoveredOrder.sales, 2)}</span>
              </div>
              <div className="flex justify-between gap-3 font-mono tabular-nums">
                <span className="text-slate-400">Profit</span>
                <span className={hoveredOrder.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                  {formatCurrency(hoveredOrder.profit, 2)} ({formatPercent(hoveredOrder.marginPct)})
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
