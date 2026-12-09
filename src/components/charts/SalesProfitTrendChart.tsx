import { useState } from 'react';
import { CrossFilter, TimeSeriesPoint } from '../../types/sales';
import { formatCompactCurrency, formatCurrency, formatPercent } from '../../utils/biEngine';

interface SalesProfitTrendChartProps {
  data: TimeSeriesPoint[];
  granularity: 'month' | 'quarter';
  onGranularityChange: (next: 'month' | 'quarter') => void;
  crossFilter: CrossFilter;
  onToggleCrossFilter: (cf: CrossFilter) => void;
}

export function SalesProfitTrendChart({
  data,
  granularity,
  onGranularityChange,
  crossFilter,
  onToggleCrossFilter,
}: SalesProfitTrendChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const width = 760;
  const height = 270;
  const margin = { top: 20, right: 56, bottom: 44, left: 60 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;

  const maxSales = Math.max(100, ...data.map((d) => d.sales)) * 1.12;
  const maxProfit = Math.max(50, ...data.map((d) => d.profit)) * 1.15;
  const minProfit = Math.min(0, ...data.map((d) => d.profit));
  const profitRange = Math.max(1, maxProfit - minProfit);

  const barSlot = data.length > 0 ? plotW / data.length : plotW;
  const barW = Math.min(28, Math.max(8, barSlot * 0.62));

  const getSalesY = (val: number) => plotH - (val / maxSales) * plotH;
  const getProfitY = (val: number) => plotH - ((val - minProfit) / profitRange) * plotH;

  const activeDim = granularity === 'month' ? 'monthKey' : 'quarter';
  const selectedKey = crossFilter?.dimension === activeDim ? crossFilter.value : null;

  const linePath = data
    .map((d, i) => {
      const cx = i * barSlot + barSlot / 2;
      const cy = getProfitY(d.profit);
      return `${i === 0 ? 'M' : 'L'} ${cx.toFixed(1)} ${cy.toFixed(1)}`;
    })
    .join(' ');

  const hoveredPoint = hoveredIndex !== null ? data[hoveredIndex] : null;
  const salesTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => maxSales * t);

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Sales &amp; Profit Trajectory
          </h3>
          <p className="text-xs text-slate-500">
            Bars show revenue · Line tracks net profit · Click any period to cross-filter
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Legend */}
          <div className="hidden sm:flex items-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-teal-700 rounded-xs inline-block" />
              Sales
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-blue-700 inline-block" />
              Profit
            </span>
          </div>

          {/* Granularity Segmented Control */}
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => onGranularityChange('month')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                granularity === 'month'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => onGranularityChange('quarter')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                granularity === 'quarter'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Quarterly
            </button>
          </div>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-[270px] flex items-center justify-center text-xs text-slate-500">
          No time-series data for active filters.
        </div>
      ) : (
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto overflow-visible"
            role="img"
            aria-label="Monthly or Quarterly Sales and Profit Combo Chart"
          >
            <g transform={`translate(${margin.left}, ${margin.top})`}>
              {/* Horizontal Gridlines & Left Sales Axis */}
              {salesTicks.map((tick, idx) => {
                const y = getSalesY(tick);
                return (
                  <g key={idx}>
                    <line
                      x1={0}
                      y1={y}
                      x2={plotW}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray={idx === 0 ? undefined : '2 3'}
                    />
                    <text
                      x={-8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-500 text-[10px] font-mono tabular-nums"
                    >
                      {formatCompactCurrency(tick)}
                    </text>
                  </g>
                );
              })}

              {/* Right Profit Axis Labels */}
              {[0, 0.5, 1].map((t, idx) => {
                const val = minProfit + profitRange * t;
                const y = getProfitY(val);
                return (
                  <text
                    key={idx}
                    x={plotW + 8}
                    y={y + 3}
                    textAnchor="start"
                    className="fill-blue-700 text-[10px] font-mono tabular-nums"
                  >
                    {formatCompactCurrency(val)}
                  </text>
                );
              })}

              {/* Hover Column Backdrop */}
              {hoveredIndex !== null && (
                <rect
                  x={hoveredIndex * barSlot}
                  y={0}
                  width={barSlot}
                  height={plotH}
                  fill="#F1F5F9"
                  rx={3}
                />
              )}

              {/* Sales Bars */}
              {data.map((d, i) => {
                const x = i * barSlot + (barSlot - barW) / 2;
                const y = getSalesY(d.sales);
                const barHeight = Math.max(2, plotH - y);
                const isSelected = selectedKey === d.key;
                const isDimmed = selectedKey !== null && !isSelected;

                return (
                  <g
                    key={d.key}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIndex(i)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onClick={() =>
                      onToggleCrossFilter(
                        isSelected
                          ? null
                          : {
                              dimension: activeDim,
                              value: d.key,
                              label: `${granularity === 'month' ? 'Month' : 'Quarter'}: ${d.label}`,
                            }
                      )
                    }
                  >
                    <rect
                      x={i * barSlot}
                      y={0}
                      width={barSlot}
                      height={plotH}
                      fill="transparent"
                    />
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barHeight}
                      rx={2}
                      fill="#0F766E"
                      opacity={isDimmed ? 0.25 : 0.9}
                      stroke={isSelected ? '#0F172A' : 'none'}
                      strokeWidth={isSelected ? 1.5 : 0}
                    />
                    {/* X-axis tick labels */}
                    {(data.length <= 12 || i % 2 === 0 || i === data.length - 1) && (
                      <text
                        x={i * barSlot + barSlot / 2}
                        y={plotH + 16}
                        textAnchor="middle"
                        className={`text-[10px] font-mono tabular-nums ${
                          isSelected ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                        }`}
                      >
                        {d.label}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Profit Trend Line */}
              <path
                d={linePath}
                fill="none"
                stroke="#1D4ED8"
                strokeWidth={2}
                strokeLinejoin="round"
                className="pointer-events-none"
              />

              {/* Profit Nodes */}
              {data.map((d, i) => {
                const cx = i * barSlot + barSlot / 2;
                const cy = getProfitY(d.profit);
                const isSelected = selectedKey === d.key;
                const isDimmed = selectedKey !== null && !isSelected;
                return (
                  <circle
                    key={`pt-${d.key}`}
                    cx={cx}
                    cy={cy}
                    r={hoveredIndex === i || isSelected ? 4.5 : 3}
                    fill={d.profit < 0 ? '#DC2626' : '#1D4ED8'}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                    opacity={isDimmed ? 0.3 : 1}
                    className="pointer-events-none"
                  />
                );
              })}
            </g>
          </svg>

          {/* Floating Tooltip */}
          {hoveredPoint && hoveredIndex !== null && (
            <div
              className="pointer-events-none absolute top-2 z-20 bg-slate-900 text-white rounded-md px-3 py-2 text-xs shadow-md border border-slate-700 min-w-[175px]"
              style={{
                left: `${Math.min(72, Math.max(6, ((hoveredIndex + 0.5) / data.length) * 100))}%`,
                transform: 'translateX(-50%)',
              }}
            >
              <div className="font-semibold text-slate-100 mb-1">{hoveredPoint.label}</div>
              <div className="flex justify-between gap-4 font-mono tabular-nums">
                <span className="text-slate-300">Sales</span>
                <span>{formatCurrency(hoveredPoint.sales, 2)}</span>
              </div>
              <div className="flex justify-between gap-4 font-mono tabular-nums">
                <span className="text-slate-300">Profit</span>
                <span className={hoveredPoint.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                  {formatCurrency(hoveredPoint.profit, 2)}
                </span>
              </div>
              <div className="flex justify-between gap-4 font-mono tabular-nums">
                <span className="text-slate-300">Margin</span>
                <span>{formatPercent(hoveredPoint.marginPct)}</span>
              </div>
              <div className="flex justify-between gap-4 font-mono tabular-nums text-slate-400 mt-1 pt-1 border-t border-slate-700">
                <span>Orders</span>
                <span>{hoveredPoint.orders} ({hoveredPoint.units} units)</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
