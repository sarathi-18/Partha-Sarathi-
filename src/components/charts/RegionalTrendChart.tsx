import { useMemo, useState } from 'react';
import { CrossFilter, SalesRecord } from '../../types/sales';
import { formatCompactCurrency, formatCurrency } from '../../utils/biEngine';

interface RegionalTrendChartProps {
  records: SalesRecord[];
  regions: string[];
  crossFilter: CrossFilter;
  onToggleCrossFilter: (cf: CrossFilter) => void;
}

const REGION_PALETTE: Record<string, string> = {
  East: '#0F766E',
  West: '#1D4ED8',
  Central: '#D97706',
  South: '#0369A1',
  North: '#64748B',
};

export function RegionalTrendChart({
  records,
  regions,
  crossFilter,
  onToggleCrossFilter,
}: RegionalTrendChartProps) {
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  const { months, series, maxVal } = useMemo(() => {
    const monthLabels = new Map<string, string>();
    const byRegionMonth = new Map<string, number>();

    for (const r of records) {
      monthLabels.set(r.monthKey, r.monthLabel);
      const key = `${r.region}::${r.monthKey}`;
      byRegionMonth.set(key, (byRegionMonth.get(key) ?? 0) + r.sales);
    }

    const sortedMonths = Array.from(monthLabels.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([key, label]) => ({ key, label }));

    let max = 100;
    const regionSeries = regions.map((reg) => {
      const points = sortedMonths.map((m) => {
        const val = byRegionMonth.get(`${reg}::${m.key}`) ?? 0;
        if (val > max) max = val;
        return val;
      });
      return {
        region: reg,
        color: REGION_PALETTE[reg] || '#475569',
        points,
      };
    });

    return { months: sortedMonths, series: regionSeries, maxVal: max * 1.1 };
  }, [records, regions]);

  const width = 620;
  const height = 240;
  const margin = { top: 16, right: 20, bottom: 36, left: 56 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;

  const selectedRegion = crossFilter?.dimension === 'region' ? crossFilter.value : null;
  const stepX = months.length > 1 ? plotW / (months.length - 1) : plotW;
  const getY = (val: number) => plotH - (val / maxVal) * plotH;

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Regional Revenue Velocity</h3>
          <p className="text-xs text-slate-500">Monthly sales trajectory by territory</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {series.map((s) => {
            const isSelected = selectedRegion === s.region;
            const isDimmed = selectedRegion !== null && !isSelected;
            return (
              <button
                key={s.region}
                type="button"
                onClick={() =>
                  onToggleCrossFilter(
                    isSelected
                      ? null
                      : { dimension: 'region', value: s.region, label: `Region: ${s.region}` }
                  )
                }
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] font-medium transition-opacity cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50 text-slate-900'
                    : 'border-slate-200 text-slate-700 hover:border-slate-300'
                } ${isDimmed ? 'opacity-35' : 'opacity-100'}`}
              >
                <span className="w-2 h-2 rounded-xs" style={{ backgroundColor: s.color }} />
                {s.region}
              </button>
            );
          })}
        </div>
      </div>

      {months.length === 0 ? (
        <div className="h-[240px] flex items-center justify-center text-xs text-slate-500">
          No regional trend data available.
        </div>
      ) : (
        <div className="relative w-full">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
            <g transform={`translate(${margin.left}, ${margin.top})`}>
              {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
                const tick = maxVal * t;
                const y = getY(tick);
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

              {months.map((m, idx) => {
                const x = months.length === 1 ? plotW / 2 : idx * stepX;
                return (
                  <g key={m.key}>
                    {(months.length <= 10 || idx % 3 === 0 || idx === months.length - 1) && (
                      <text
                        x={x}
                        y={plotH + 16}
                        textAnchor="middle"
                        className="fill-slate-500 text-[10px] font-mono tabular-nums"
                      >
                        {m.label}
                      </text>
                    )}
                    <rect
                      x={x - stepX / 2}
                      y={0}
                      width={Math.max(12, stepX)}
                      height={plotH}
                      fill="transparent"
                      onMouseEnter={() => setHoveredMonthIdx(idx)}
                      onMouseLeave={() => setHoveredMonthIdx(null)}
                    />
                  </g>
                );
              })}

              {hoveredMonthIdx !== null && (
                <line
                  x1={months.length === 1 ? plotW / 2 : hoveredMonthIdx * stepX}
                  y1={0}
                  x2={months.length === 1 ? plotW / 2 : hoveredMonthIdx * stepX}
                  y2={plotH}
                  stroke="#94A3B8"
                  strokeDasharray="3 3"
                  className="pointer-events-none"
                />
              )}

              {series.map((s) => {
                const isSelected = selectedRegion === s.region;
                const isDimmed = selectedRegion !== null && !isSelected;
                const path = s.points
                  .map((val, idx) => {
                    const x = months.length === 1 ? plotW / 2 : idx * stepX;
                    const y = getY(val);
                    return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                  })
                  .join(' ');

                return (
                  <path
                    key={s.region}
                    d={path}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={isSelected ? 2.5 : 1.75}
                    opacity={isDimmed ? 0.2 : 0.9}
                    strokeLinejoin="round"
                    className="pointer-events-none transition-opacity duration-150"
                  />
                );
              })}
            </g>
          </svg>

          {hoveredMonthIdx !== null && months[hoveredMonthIdx] && (
            <div className="pointer-events-none absolute top-2 right-2 z-20 bg-slate-900 text-white rounded-md px-3 py-2 text-xs shadow-md border border-slate-700 min-w-[165px]">
              <div className="font-semibold mb-1 text-slate-100">
                {months[hoveredMonthIdx].label}
              </div>
              {series
                .slice()
                .sort((a, b) => b.points[hoveredMonthIdx] - a.points[hoveredMonthIdx])
                .map((s) => (
                  <div key={s.region} className="flex items-center justify-between gap-3 font-mono tabular-nums">
                    <span className="flex items-center gap-1.5 text-slate-300">
                      <span className="w-2 h-2 rounded-xs" style={{ backgroundColor: s.color }} />
                      {s.region}
                    </span>
                    <span>{formatCurrency(s.points[hoveredMonthIdx])}</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
