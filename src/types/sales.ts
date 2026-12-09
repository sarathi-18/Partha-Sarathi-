export interface SalesRecord {
  orderId: string;
  orderDate: string; // YYYY-MM-DD
  year: string;
  monthKey: string; // YYYY-MM
  monthLabel: string; // e.g. Jan '25
  quarter: string; // e.g. 2025 Q1
  region: string;
  customerSegment: string;
  category: string;
  subCategory: string;
  product: string;
  quantity: number;
  unitPrice: number;
  discount: number; // 0 to 1
  discountTier: string; // e.g. "0%", "5%", "10%", "15%", "20%"
  sales: number;
  profit: number;
  marginPct: number;
  grossAmount: number;
  discountAmount: number;
  impliedCost: number;
}

export type ReportPage = 'overview' | 'products' | 'regions' | 'orders';

export type CrossFilterDimension =
  | 'monthKey'
  | 'quarter'
  | 'region'
  | 'customerSegment'
  | 'category'
  | 'subCategory'
  | 'product'
  | 'discountTier';

export type CrossFilter = {
  dimension: CrossFilterDimension;
  value: string;
  label: string;
  secondaryDimension?: CrossFilterDimension;
  secondaryValue?: string;
} | null;

export interface SlicerState {
  searchQuery: string;
  dateFrom: string;
  dateTo: string;
  years: string[];
  regions: string[];
  segments: string[];
  categories: string[];
  subCategories: string[];
  discountTiers: string[];
  lossMakingOnly: boolean;
}

export interface KpiSummary {
  totalSales: number;
  totalProfit: number;
  profitMarginPct: number;
  orderCount: number;
  totalUnits: number;
  avgOrderValue: number;
  avgDiscountPct: number;
  lossOrderCount: number;
  lossOrderValue: number;
  yoySalesDeltaPct: number | null;
  yoyProfitDeltaPct: number | null;
}

export interface DimensionBucket {
  key: string;
  label: string;
  parentCategory?: string;
  sales: number;
  profit: number;
  marginPct: number;
  orders: number;
  units: number;
  avgDiscountPct: number;
  lossCount: number;
  shareOfSalesPct: number;
}

export interface TimeSeriesPoint {
  key: string;
  label: string;
  sales: number;
  profit: number;
  marginPct: number;
  orders: number;
  units: number;
}

export interface MatrixCell {
  sales: number;
  profit: number;
  marginPct: number;
  orders: number;
  units: number;
}

export interface MatrixRow {
  key: string;
  label: string;
  level: 'category' | 'subCategory';
  parentCategory?: string;
  cells: Record<string, MatrixCell>;
  total: MatrixCell;
}

export interface DatasetMetadata {
  fileName: string;
  isDefault: boolean;
  rowCount: number;
  minDate: string;
  maxDate: string;
  loadedAt: string;
}
