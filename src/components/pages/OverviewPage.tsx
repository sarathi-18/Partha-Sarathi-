import { useMemo, useState } from 'react';
import { CrossFilter, SalesRecord, SlicerState } from '../../types/sales';
import {
  aggregateByDimension,
  aggregateByTime,
  getRecordsForVisual,
} from '../../utils/biEngine';
import { HorizontalBarVisual } from '../charts/HorizontalBarVisual';
import { SalesProfitTrendChart } from '../charts/SalesProfitTrendChart';
import { SegmentDonutChart } from '../charts/SegmentDonutChart';

interface OverviewPageProps {
  allRecords: SalesRecord[];
  slicers: SlicerState;
  crossFilter: CrossFilter;
  onToggleCrossFilter: (cf: CrossFilter) => void;
}

export function OverviewPage({
  allRecords,
  slicers,
  crossFilter,
  onToggleCrossFilter,
}: OverviewPageProps) {
  const [granularity, setGranularity] = useState<'month' | 'quarter'>('month');

  const timeRecords = useMemo(
    () => getRecordsForVisual(allRecords, slicers, crossFilter, ['monthKey', 'quarter']),
    [allRecords, slicers, crossFilter]
  );

  const timeData = useMemo(
    () => aggregateByTime(timeRecords, granularity),
    [timeRecords, granularity]
  );

  const subCategoryRecords = useMemo(
    () => getRecordsForVisual(allRecords, slicers, crossFilter, ['subCategory']),
    [allRecords, slicers, crossFilter]
  );
  const subCategoryBuckets = useMemo(
    () => aggregateByDimension(subCategoryRecords, 'subCategory', 'sales'),
    [subCategoryRecords]
  );

  const segmentRecords = useMemo(
    () => getRecordsForVisual(allRecords, slicers, crossFilter, ['customerSegment']),
    [allRecords, slicers, crossFilter]
  );
  const segmentBuckets = useMemo(
    () => aggregateByDimension(segmentRecords, 'customerSegment', 'sales'),
    [segmentRecords]
  );

  const regionRecords = useMemo(
    () => getRecordsForVisual(allRecords, slicers, crossFilter, ['region']),
    [allRecords, slicers, crossFilter]
  );
  const regionBuckets = useMemo(
    () => aggregateByDimension(regionRecords, 'region', 'sales'),
    [regionRecords]
  );

  const categoryRecords = useMemo(
    () => getRecordsForVisual(allRecords, slicers, crossFilter, ['category']),
    [allRecords, slicers, crossFilter]
  );
  const categoryBuckets = useMemo(
    () => aggregateByDimension(categoryRecords, 'category', 'sales'),
    [categoryRecords]
  );

  return (
    <div className="space-y-4">
      {/* Row 1: Primary Time-Series Combo Chart (8 cols) + Segment Donut (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8">
          <SalesProfitTrendChart
            data={timeData}
            granularity={granularity}
            onGranularityChange={setGranularity}
            crossFilter={crossFilter}
            onToggleCrossFilter={onToggleCrossFilter}
          />
        </div>
        <div className="xl:col-span-4">
          <SegmentDonutChart
            buckets={segmentBuckets}
            crossFilter={crossFilter}
            onToggleCrossFilter={onToggleCrossFilter}
          />
        </div>
      </div>

      {/* Row 2: Sub-Category Ranking (5 cols) + Category Summary (3 cols) + Region Ranking (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5">
          <HorizontalBarVisual
            title="Sub-Category Performance"
            subtitle="Ranked by Sales or Profit · Click to cross-filter"
            buckets={subCategoryBuckets}
            dimension="subCategory"
            crossFilter={crossFilter}
            onToggleCrossFilter={onToggleCrossFilter}
            accentColor="#0F766E"
          />
        </div>
        <div className="lg:col-span-3">
          <HorizontalBarVisual
            title="Category Mix"
            subtitle="Primary product lines"
            buckets={categoryBuckets}
            dimension="category"
            crossFilter={crossFilter}
            onToggleCrossFilter={onToggleCrossFilter}
            accentColor="#D97706"
          />
        </div>
        <div className="lg:col-span-4">
          <HorizontalBarVisual
            title="Sales by Region"
            subtitle="Territory revenue & profit margin"
            buckets={regionBuckets}
            dimension="region"
            crossFilter={crossFilter}
            onToggleCrossFilter={onToggleCrossFilter}
            accentColor="#1D4ED8"
          />
        </div>
      </div>
    </div>
  );
}
