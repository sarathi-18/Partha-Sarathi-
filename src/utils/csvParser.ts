import { SalesRecord } from '../types/sales';

const REQUIRED_COLUMNS = [
  'Order ID',
  'Order Date',
  'Region',
  'Customer Segment',
  'Category',
  'Sub-Category',
  'Product',
  'Quantity',
  'Unit Price',
  'Discount',
  'Sales',
  'Profit',
] as const;

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getDiscountTierLabel(discount: number): string {
  const pct = Math.round(discount * 100);
  if (pct === 0) return '0% (Full Price)';
  if (pct <= 5) return '5%';
  if (pct <= 10) return '10%';
  if (pct <= 15) return '15%';
  return '20%+';
}

function parseCsvMatrix(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell !== '')) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell !== '')) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField !== '' || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell !== '')) {
      rows.push(currentRow);
    }
  }

  return rows;
}

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function toNumber(raw: string, fallback = 0): number {
  const cleaned = raw.replace(/[$,\s%]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export interface CsvParseResult {
  records: SalesRecord[];
  error: string | null;
}

export function parseSalesCsv(rawText: string): CsvParseResult {
  const matrix = parseCsvMatrix(rawText);
  if (matrix.length < 2) {
    return { records: [], error: 'The CSV file must include a header row and at least one order record.' };
  }

  const headerRow = matrix[0];
  const headerIndexMap = new Map<string, number>();
  headerRow.forEach((col, idx) => {
    headerIndexMap.set(normalizeHeader(col), idx);
  });

  const missingColumns: string[] = [];
  const colIdx: Record<(typeof REQUIRED_COLUMNS)[number], number> = {} as Record<
    (typeof REQUIRED_COLUMNS)[number],
    number
  >;

  for (const required of REQUIRED_COLUMNS) {
    const idx = headerIndexMap.get(normalizeHeader(required));
    if (idx === undefined) {
      missingColumns.push(required);
    } else {
      colIdx[required] = idx;
    }
  }

  if (missingColumns.length > 0) {
    return {
      records: [],
      error: `Missing required columns: ${missingColumns.join(', ')}.`,
    };
  }

  const records: SalesRecord[] = [];
  for (let r = 1; r < matrix.length; r++) {
    const row = matrix[r];
    if (row.length < REQUIRED_COLUMNS.length) continue;

    const orderId = row[colIdx['Order ID']] || `ORD-${r}`;
    const rawDate = row[colIdx['Order Date']] || '';
    const parsedDate = parseIsoDate(rawDate);
    if (!parsedDate) continue;

    const { isoDate, year, monthIndex } = parsedDate;
    const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
    const monthLabel = `${MONTH_NAMES[monthIndex]} '${year.slice(-2)}`;
    const quarterNum = Math.floor(monthIndex / 3) + 1;
    const quarter = `${year} Q${quarterNum}`;

    const quantity = Math.max(0, toNumber(row[colIdx['Quantity']], 0));
    const unitPrice = toNumber(row[colIdx['Unit Price']], 0);
    let discount = toNumber(row[colIdx['Discount']], 0);
    if (discount > 1 && discount <= 100) {
      discount = discount / 100;
    }
    const sales = toNumber(row[colIdx['Sales']], 0);
    const profit = toNumber(row[colIdx['Profit']], 0);
    const grossAmount = quantity * unitPrice;
    const discountAmount = Math.max(0, grossAmount - sales);
    const impliedCost = sales - profit;
    const marginPct = sales !== 0 ? (profit / sales) * 100 : 0;

    records.push({
      orderId,
      orderDate: isoDate,
      year,
      monthKey,
      monthLabel,
      quarter,
      region: row[colIdx['Region']] || 'Unspecified',
      customerSegment: row[colIdx['Customer Segment']] || 'Unspecified',
      category: row[colIdx['Category']] || 'Unspecified',
      subCategory: row[colIdx['Sub-Category']] || 'Unspecified',
      product: row[colIdx['Product']] || 'Unspecified',
      quantity,
      unitPrice,
      discount,
      discountTier: getDiscountTierLabel(discount),
      sales,
      profit,
      marginPct,
      grossAmount,
      discountAmount,
      impliedCost,
    });
  }

  if (records.length === 0) {
    return {
      records: [],
      error: 'No valid sales rows were found. Verify date format (YYYY-MM-DD) and numeric fields.',
    };
  }

  records.sort((a, b) => a.orderDate.localeCompare(b.orderDate));
  return { records, error: null };
}

function parseIsoDate(raw: string): { isoDate: string; year: string; monthIndex: number } | null {
  const trimmed = raw.trim();
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(trimmed);
  if (isoMatch) {
    const year = isoMatch[1];
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return {
        isoDate: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        year,
        monthIndex: month - 1,
      };
    }
  }

  const fallback = new Date(trimmed);
  if (!Number.isNaN(fallback.getTime())) {
    const year = String(fallback.getUTCFullYear());
    const monthIndex = fallback.getUTCMonth();
    const day = fallback.getUTCDate();
    return {
      isoDate: `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      year,
      monthIndex,
    };
  }

  return null;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportSalesToCsv(records: SalesRecord[], fileName: string): void {
  const headers = [
    'Order ID',
    'Order Date',
    'Region',
    'Customer Segment',
    'Category',
    'Sub-Category',
    'Product',
    'Quantity',
    'Unit Price',
    'Discount',
    'Sales',
    'Profit',
  ];

  const lines = [
    headers.join(','),
    ...records.map((r) =>
      [
        r.orderId,
        r.orderDate,
        r.region,
        r.customerSegment,
        r.category,
        r.subCategory,
        r.product,
        r.quantity,
        r.unitPrice.toFixed(2),
        r.discount.toFixed(2),
        r.sales.toFixed(2),
        r.profit.toFixed(2),
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
