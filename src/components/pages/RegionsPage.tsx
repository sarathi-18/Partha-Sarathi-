import { useMemo } from 'react';
import { CrossFilter, SalesRecord, SlicerState } from '../../types/sales';
import {
  aggregateByDimension,
  buildRegionCategoryMatrix,
  formatCurrency,
  formatPercent,
  getRecordsForVisual,
} from '../../utils/biEngine';
import { HorizontalBarVisual } from '../charts/HorizontalBarVisual';
import { RegionCategoryMatrix } from '../charts/RegionCategoryMatrix';
import { RegionalTrendChart } from '../charts/RegionalTrendChart';

interface RegionsPageProps {
  allRecords: SalesRecord[];
  regionsList: string[];
  slicers: SlicerState;
  crossFilter: CrossFilter;
  onToggleCrossFilter: (cf: CrossFilter) => void;
}

export function RegionsPage({
  allRecords,
  regionsList,
  slicers,
  crossFilter,
  onToggleCrossFilter,
}: RegionsPageProps) {
  const matrixRecords = useMemo(
    () => getRecordsForVisual(allRecords, slicers, crossFilter, ['region', 'category', 'subCategory']),
    [allRecords, slicers, crossFilter]
  );

  const activeRegions = useMemo(() => {
    const present = Array.from(new Set(matrixRecords.map((r) => r.region))).sort();
    return present.length > 0 ? present : regionsList;
  }, [matrixRecords, regionsList]);

  const matrix = useMemo(
    () => buildRegionCategoryMatrix(matrixRecords, activeRegions),
    [matrixRecords, activeRegions]
  );

  const regionRecords = useMemo(
    () => getRecordsForVisual(allRecords, slicers, crossFilter, ['region']),
    [allRecords, slicers, crossFilter]
  );

  const regionBuckets = useMemo(
    () => aggregateByDimension(regionRecords, 'region', 'sales'),
    [regionRecords]
  );

  // Build Region x Segment mix breakdown
  const regionSegmentMix = useMemo(() => {
    const segments = Array.from(new Set(regionRecords.map((r) => r.customerSegment))).sort();
    const rows = regionBuckets.map((rb) => {
      const regRows = regionRecords.filter((r) => r.region === rb.key);
      const segTotals: Record<string, number> = {};
      for (const seg of segments) {
        segTotals[seg] = regRows
          .filter((r) => r.customerSegment === seg)
          .reduce((sum, r) => sum + r.sales, 0);
      }
      return {
        region: rb.key,
        totalSales: rb.sales,
        profit: rb.profit,
        marginPct: rb.marginPct,
        orders: rb.orders,
        segTotals,
      };
    });
    return { segments, rows };
  }, [regionRecords, regionBuckets]);

  const segColors: Record<string, string> = {
    Consumer: '#0F766E',
    Corporate: '#1D4ED8',
    'Home Office': '#D97706',
  };

  return (
    <div className="space-y-4">
      {/* Row 1: Power BI Matrix Table */}
      <RegionCategoryMatrix
        regions={activeRegions}
        rows={matrix.rows}
        columnTotals={matrix.columnTotals}
        grandTotal={matrix.grandTotal}
        crossFilter={crossFilter}
        onToggleCrossFilter={onToggleCrossFilter}
      />

      {/* Row 2: Regional Trend (7 cols) + Region Leaderboard (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7">
          <RegionalTrendChart
            records={regionRecords}
            regions={activeRegions}
            crossFilter={crossFilter}
            onToggleCrossFilter={onToggleCrossFilter}
          />
        </div>
        <div className="xl:col-span-5">
          <HorizontalBarVisual
            title="Territory Revenue &amp; Margin"
            subtitle="Click region bar to cross-filter"
            buckets={regionBuckets}
            dimension="region"
            crossFilter={crossFilter}
            onToggleCrossFilter={onToggleCrossFilter}
            accentColor="#1D4ED8"
          />
        </div>
      </div>

      {/* Row 3: Regional Segment Mix Stacked Bars */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Segment Composition by Region
            </h3>
            <p className="text-xs text-slate-500">
              Share of regional revenue across Consumer, Corporate, and Home Office
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-600">
            {regionSegmentMix.segments.map((seg) => (
              <span key={seg} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs"
                  style={{ backgroundColor: segColors[seg] || '#475569' }}
                />
                {seg}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {regionSegmentMix.rows.map((row) => (
            <div key={row.region} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">{row.region}</span>
                <span className="font-mono tabular-nums text-slate-600">
                  {formatCurrency(row.totalSales)} · Profit {formatCurrency(row.profit)} (
                  {formatPercent(row.marginPct)})
                </span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-xs overflow-hidden flex">
                {regionSegmentMix.segments.map((seg) => {
                  const val = row.segTotals[seg] ?? 0;
                  const pct = row.totalSales > 0 ? (val / row.totalSales) * 100 : 0;
                  return (
                    <div
                      key={seg}
                      title={`${row.region} · ${seg}: ${formatCurrency(val)} (${pct.toFixed(1)}%)`}
                      style={{
                        width: `${pct}%`,
                        backgroundColor: segColors[seg] || '#475569',
                      }}
                      className="h-full border-r border-white/50 last:border-r-0"
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
