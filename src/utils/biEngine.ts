import {
  CrossFilter,
  CrossFilterDimension,
  DimensionBucket,
  KpiSummary,
  MatrixCell,
  MatrixRow,
  SalesRecord,
  SlicerState,
  TimeSeriesPoint,
} from '../types/sales';

export function formatCurrency(value: number, decimals = 0): string {
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(abs);
  return value < 0 ? `-$${formatted}` : `$${formatted}`;
}

export function formatCompactCurrency(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}k`;
  return `${sign}$${abs.toFixed(0)}`;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function createDefaultSlicers(minDate = '', maxDate = ''): SlicerState {
  return {
    searchQuery: '',
    dateFrom: minDate,
    dateTo: maxDate,
    years: [],
    regions: [],
    segments: [],
    categories: [],
    subCategories: [],
    discountTiers: [],
    lossMakingOnly: false,
  };
}

export function hasActiveSlicers(
  slicers: SlicerState,
  minDate: string,
  maxDate: string
): boolean {
  return (
    slicers.searchQuery.trim() !== '' ||
    (slicers.dateFrom !== '' && slicers.dateFrom !== minDate) ||
    (slicers.dateTo !== '' && slicers.dateTo !== maxDate) ||
    slicers.years.length > 0 ||
    slicers.regions.length > 0 ||
    slicers.segments.length > 0 ||
    slicers.categories.length > 0 ||
    slicers.subCategories.length > 0 ||
    slicers.discountTiers.length > 0 ||
    slicers.lossMakingOnly
  );
}

export function applySlicers(records: SalesRecord[], slicers: SlicerState): SalesRecord[] {
  const query = slicers.searchQuery.trim().toLowerCase();

  return records.filter((r) => {
    if (slicers.dateFrom && r.orderDate < slicers.dateFrom) return false;
    if (slicers.dateTo && r.orderDate > slicers.dateTo) return false;
    if (slicers.years.length > 0 && !slicers.years.includes(r.year)) return false;
    if (slicers.regions.length > 0 && !slicers.regions.includes(r.region)) return false;
    if (slicers.segments.length > 0 && !slicers.segments.includes(r.customerSegment)) return false;
    if (slicers.categories.length > 0 && !slicers.categories.includes(r.category)) return false;
    if (slicers.subCategories.length > 0 && !slicers.subCategories.includes(r.subCategory)) return false;
    if (slicers.discountTiers.length > 0 && !slicers.discountTiers.includes(r.discountTier)) return false;
    if (slicers.lossMakingOnly && r.profit >= 0) return false;

    if (query) {
      const hay = `${r.orderId} ${r.product} ${r.subCategory} ${r.category} ${r.region} ${r.customerSegment}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }

    return true;
  });
}

function matchesCrossFilter(record: SalesRecord, cf: CrossFilter): boolean {
  if (!cf) return true;
  const primaryMatch = record[cf.dimension] === cf.value;
  if (!primaryMatch) return false;
  if (cf.secondaryDimension && cf.secondaryValue) {
    return record[cf.secondaryDimension] === cf.secondaryValue;
  }
  return true;
}

export function applyAllFilters(
  records: SalesRecord[],
  slicers: SlicerState,
  crossFilter: CrossFilter
): SalesRecord[] {
  const sliced = applySlicers(records, slicers);
  if (!crossFilter) return sliced;
  return sliced.filter((r) => matchesCrossFilter(r, crossFilter));
}

/**
 * Returns records filtered by slicers and by crossFilter ONLY when crossFilter is on a different dimension.
 * This enables Power BI highlight-and-dim behavior inside the originating visual.
 */
export function getRecordsForVisual(
  records: SalesRecord[],
  slicers: SlicerState,
  crossFilter: CrossFilter,
  ownDimensions: CrossFilterDimension[]
): SalesRecord[] {
  const sliced = applySlicers(records, slicers);
  if (!crossFilter) return sliced;
  if (ownDimensions.includes(crossFilter.dimension) && !crossFilter.secondaryDimension) {
    return sliced;
  }
  return sliced.filter((r) => matchesCrossFilter(r, crossFilter));
}

export function computeKpis(filtered: SalesRecord[], fullDataset: SalesRecord[]): KpiSummary {
  let totalSales = 0;
  let totalProfit = 0;
  let totalUnits = 0;
  let totalDiscount = 0;
  let lossOrderCount = 0;
  let lossOrderValue = 0;

  for (const r of filtered) {
    totalSales += r.sales;
    totalProfit += r.profit;
    totalUnits += r.quantity;
    totalDiscount += r.discount;
    if (r.profit < 0) {
      lossOrderCount += 1;
      lossOrderValue += r.profit;
    }
  }

  const orderCount = filtered.length;
  const profitMarginPct = totalSales !== 0 ? (totalProfit / totalSales) * 100 : 0;
  const avgOrderValue = orderCount > 0 ? totalSales / orderCount : 0;
  const avgDiscountPct = orderCount > 0 ? (totalDiscount / orderCount) * 100 : 0;

  // Compute comparable YoY delta if both 2025 and 2026 exist in the filtered set
  const months2026 = new Set(
    filtered.filter((r) => r.year === '2026').map((r) => r.monthKey.slice(5))
  );
  let yoySalesDeltaPct: number | null = null;
  let yoyProfitDeltaPct: number | null = null;

  if (months2026.size > 0) {
    const sales2026 = filtered
      .filter((r) => r.year === '2026')
      .reduce((acc, r) => acc + r.sales, 0);
    const profit2026 = filtered
      .filter((r) => r.year === '2026')
      .reduce((acc, r) => acc + r.profit, 0);

    // Compare against matching calendar months in 2025 from the filtered set (or full if 2026 year slicer wasn't active)
    const base2025Source = filtered.some((r) => r.year === '2025') ? filtered : fullDataset;
    const comparable2025 = base2025Source.filter(
      (r) => r.year === '2025' && months2026.has(r.monthKey.slice(5))
    );

    if (comparable2025.length > 0) {
      const sales2025 = comparable2025.reduce((acc, r) => acc + r.sales, 0);
      const profit2025 = comparable2025.reduce((acc, r) => acc + r.profit, 0);
      if (sales2025 > 0) {
        yoySalesDeltaPct = ((sales2026 - sales2025) / sales2025) * 100;
      }
      if (profit2025 !== 0) {
        yoyProfitDeltaPct = ((profit2026 - profit2025) / Math.abs(profit2025)) * 100;
      }
    }
  }

  return {
    totalSales,
    totalProfit,
    profitMarginPct,
    orderCount,
    totalUnits,
    avgOrderValue,
    avgDiscountPct,
    lossOrderCount,
    lossOrderValue,
    yoySalesDeltaPct,
    yoyProfitDeltaPct,
  };
}

export function aggregateByTime(
  records: SalesRecord[],
  granularity: 'month' | 'quarter'
): TimeSeriesPoint[] {
  const map = new Map<string, TimeSeriesPoint>();

  for (const r of records) {
    const key = granularity === 'month' ? r.monthKey : r.quarter;
    const label = granularity === 'month' ? r.monthLabel : r.quarter;

    const existing = map.get(key);
    if (existing) {
      existing.sales += r.sales;
      existing.profit += r.profit;
      existing.orders += 1;
      existing.units += r.quantity;
    } else {
      map.set(key, {
        key,
        label,
        sales: r.sales,
        profit: r.profit,
        marginPct: 0,
        orders: 1,
        units: r.quantity,
      });
    }
  }

  const points = Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
  for (const p of points) {
    p.marginPct = p.sales !== 0 ? (p.profit / p.sales) * 100 : 0;
  }
  return points;
}

export function aggregateByDimension(
  records: SalesRecord[],
  dimension: 'region' | 'customerSegment' | 'category' | 'subCategory' | 'product' | 'discountTier',
  sortBy: 'sales' | 'profit' | 'marginPct' | 'natural' = 'sales'
): DimensionBucket[] {
  const totalSalesAll = records.reduce((sum, r) => sum + r.sales, 0);
  const map = new Map<
    string,
    {
      sales: number;
      profit: number;
      orders: number;
      units: number;
      discountSum: number;
      lossCount: number;
      parentCategory?: string;
    }
  >();

  for (const r of records) {
    const key = r[dimension];
    const current = map.get(key);
    if (current) {
      current.sales += r.sales;
      current.profit += r.profit;
      current.orders += 1;
      current.units += r.quantity;
      current.discountSum += r.discount;
      if (r.profit < 0) current.lossCount += 1;
    } else {
      map.set(key, {
        sales: r.sales,
        profit: r.profit,
        orders: 1,
        units: r.quantity,
        discountSum: r.discount,
        lossCount: r.profit < 0 ? 1 : 0,
        parentCategory: dimension === 'subCategory' || dimension === 'product' ? r.category : undefined,
      });
    }
  }

  const buckets: DimensionBucket[] = Array.from(map.entries()).map(([key, agg]) => ({
    key,
    label: key,
    parentCategory: agg.parentCategory,
    sales: agg.sales,
    profit: agg.profit,
    marginPct: agg.sales !== 0 ? (agg.profit / agg.sales) * 100 : 0,
    orders: agg.orders,
    units: agg.units,
    avgDiscountPct: agg.orders > 0 ? (agg.discountSum / agg.orders) * 100 : 0,
    lossCount: agg.lossCount,
    shareOfSalesPct: totalSalesAll !== 0 ? (agg.sales / totalSalesAll) * 100 : 0,
  }));

  if (sortBy === 'natural' && dimension === 'discountTier') {
    const order = ['0% (Full Price)', '5%', '10%', '15%', '20%+'];
    buckets.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  } else if (sortBy !== 'natural') {
    buckets.sort((a, b) => b[sortBy] - a[sortBy]);
  }

  return buckets;
}

export function buildRegionCategoryMatrix(
  records: SalesRecord[],
  regions: string[]
): { rows: MatrixRow[]; columnTotals: Record<string, MatrixCell>; grandTotal: MatrixCell } {
  const emptyCell = (): MatrixCell => ({ sales: 0, profit: 0, marginPct: 0, orders: 0, units: 0 });
  const catMap = new Map<string, MatrixRow>();
  const subMap = new Map<string, MatrixRow>();
  const columnTotals: Record<string, MatrixCell> = {};
  for (const reg of regions) {
    columnTotals[reg] = emptyCell();
  }
  const grandTotal = emptyCell();

  for (const r of records) {
    // Category row
    let catRow = catMap.get(r.category);
    if (!catRow) {
      const cells: Record<string, MatrixCell> = {};
      for (const reg of regions) cells[reg] = emptyCell();
      catRow = { key: r.category, label: r.category, level: 'category', cells, total: emptyCell() };
      catMap.set(r.category, catRow);
    }

    // SubCategory row
    const subKey = `${r.category}::${r.subCategory}`;
    let subRow = subMap.get(subKey);
    if (!subRow) {
      const cells: Record<string, MatrixCell> = {};
      for (const reg of regions) cells[reg] = emptyCell();
      subRow = {
        key: r.subCategory,
        label: r.subCategory,
        level: 'subCategory',
        parentCategory: r.category,
        cells,
        total: emptyCell(),
      };
      subMap.set(subKey, subRow);
    }

    const addMetrics = (cell: MatrixCell) => {
      cell.sales += r.sales;
      cell.profit += r.profit;
      cell.orders += 1;
      cell.units += r.quantity;
    };

    if (catRow.cells[r.region]) addMetrics(catRow.cells[r.region]);
    addMetrics(catRow.total);

    if (subRow.cells[r.region]) addMetrics(subRow.cells[r.region]);
    addMetrics(subRow.total);

    if (columnTotals[r.region]) addMetrics(columnTotals[r.region]);
    addMetrics(grandTotal);
  }

  const finalizeCell = (cell: MatrixCell) => {
    cell.marginPct = cell.sales !== 0 ? (cell.profit / cell.sales) * 100 : 0;
  };

  const rows: MatrixRow[] = [];
  const sortedCategories = Array.from(catMap.values()).sort((a, b) => b.total.sales - a.total.sales);

  for (const cat of sortedCategories) {
    regions.forEach((reg) => finalizeCell(cat.cells[reg]));
    finalizeCell(cat.total);
    rows.push(cat);

    const children = Array.from(subMap.values())
      .filter((s) => s.parentCategory === cat.key)
      .sort((a, b) => b.total.sales - a.total.sales);

    for (const child of children) {
      regions.forEach((reg) => finalizeCell(child.cells[reg]));
      finalizeCell(child.total);
      rows.push(child);
    }
  }

  regions.forEach((reg) => finalizeCell(columnTotals[reg]));
  finalizeCell(grandTotal);

  return { rows, columnTotals, grandTotal };
}

export function getUniqueMetadataValues(records: SalesRecord[]) {
  const years = Array.from(new Set(records.map((r) => r.year))).sort();
  const regions = Array.from(new Set(records.map((r) => r.region))).sort();
  const segments = Array.from(new Set(records.map((r) => r.customerSegment))).sort();
  const categories = Array.from(new Set(records.map((r) => r.category))).sort();
  const subCategories = Array.from(new Set(records.map((r) => r.subCategory))).sort();
  const discountTiers = ['0% (Full Price)', '5%', '10%', '15%', '20%+'].filter((tier) =>
    records.some((r) => r.discountTier === tier)
  );
  const minDate = records[0]?.orderDate ?? '';
  const maxDate = records[records.length - 1]?.orderDate ?? '';

  return { years, regions, segments, categories, subCategories, discountTiers, minDate, maxDate };
}
