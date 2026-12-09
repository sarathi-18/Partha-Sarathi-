import { ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { CrossFilter, MatrixCell, MatrixRow } from '../../types/sales';
import { formatCompactCurrency, formatPercent } from '../../utils/biEngine';

interface RegionCategoryMatrixProps {
  regions: string[];
  rows: MatrixRow[];
  columnTotals: Record<string, MatrixCell>;
  grandTotal: MatrixCell;
  crossFilter: CrossFilter;
  onToggleCrossFilter: (cf: CrossFilter) => void;
}

export function RegionCategoryMatrix({
  regions,
  rows,
  columnTotals,
  grandTotal,
  crossFilter,
  onToggleCrossFilter,
}: RegionCategoryMatrixProps) {
  const [metric, setMetric] = useState<'sales' | 'profit' | 'marginPct'>('sales');
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({
    Technology: true,
    Furniture: true,
    'Office Supplies': true,
  });

  const toggleExpand = (cat: string) => {
    setExpandedCats((prev) => ({ ...prev, [cat]: prev[cat] === false }));
  };

  // Compute max value for subtle conditional background shading on sub-category cells
  const allSubSales = rows
    .filter((r) => r.level === 'subCategory')
    .flatMap((r) => regions.map((reg) => r.cells[reg]?.sales ?? 0));
  const maxCellSales = Math.max(1, ...allSubSales);

  const visibleRows = rows.filter(
    (r) => r.level === 'category' || expandedCats[r.parentCategory || ''] !== false
  );

  const formatCellValue = (cell: MatrixCell) => {
    if (cell.orders === 0) return '—';
    if (metric === 'sales') return formatCompactCurrency(cell.sales);
    if (metric === 'profit') return formatCompactCurrency(cell.profit);
    return formatPercent(cell.marginPct);
  };

  const getCellStyle = (cell: MatrixCell, isCategory: boolean) => {
    if (cell.orders === 0) return {};
    if (metric === 'profit' || metric === 'marginPct') {
      if (cell.profit < 0) return { backgroundColor: 'rgba(220, 38, 38, 0.10)' };
      if (!isCategory && cell.marginPct >= 15) return { backgroundColor: 'rgba(22, 163, 74, 0.08)' };
      return {};
    }
    if (!isCategory) {
      const intensity = Math.min(0.16, (cell.sales / maxCellSales) * 0.16);
      return { backgroundColor: `rgba(15, 118, 110, ${intensity.toFixed(3)})` };
    }
    return {};
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Region × Category Performance Matrix
          </h3>
          <p className="text-xs text-slate-500">
            Expand categories to inspect sub-categories · Click any cell to cross-filter
          </p>
        </div>

        <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md">
          {(
            [
              { id: 'sales', label: 'Sales' },
              { id: 'profit', label: 'Profit' },
              { id: 'marginPct', label: 'Margin %' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMetric(tab.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                metric === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 pr-3 text-left font-semibold min-w-[170px]">
                Category / Sub-Category
              </th>
              {regions.map((reg) => (
                <th key={reg} className="py-2 px-2.5 text-right font-semibold min-w-[84px]">
                  {reg}
                </th>
              ))}
              <th className="py-2 pl-3 text-right font-semibold text-slate-900 min-w-[92px] border-l border-slate-200">
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visibleRows.map((row) => {
              const isCategory = row.level === 'category';
              const isExpanded = expandedCats[row.key] !== false;

              return (
                <tr
                  key={`${row.level}-${row.parentCategory ?? ''}-${row.key}`}
                  className={isCategory ? 'bg-slate-50/70 font-semibold text-slate-900' : 'text-slate-700'}
                >
                  <td className="py-2 pr-3">
                    {isCategory ? (
                      <button
                        type="button"
                        onClick={() => toggleExpand(row.key)}
                        className="inline-flex items-center gap-1.5 text-left hover:text-teal-800 cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                        )}
                        <span>{row.label}</span>
                      </button>
                    ) : (
                      <span className="pl-5 text-slate-700">{row.label}</span>
                    )}
                  </td>

                  {regions.map((reg) => {
                    const cell = row.cells[reg] || {
                      sales: 0,
                      profit: 0,
                      marginPct: 0,
                      orders: 0,
                      units: 0,
                    };
                    const dim = isCategory ? 'category' : 'subCategory';
                    const isSelected =
                      crossFilter?.dimension === dim &&
                      crossFilter.value === row.key &&
                      crossFilter.secondaryDimension === 'region' &&
                      crossFilter.secondaryValue === reg;

                    return (
                      <td
                        key={reg}
                        style={getCellStyle(cell, isCategory)}
                        onClick={() => {
                          if (cell.orders === 0) return;
                          onToggleCrossFilter(
                            isSelected
                              ? null
                              : {
                                  dimension: dim,
                                  value: row.key,
                                  label: `${row.label} · ${reg}`,
                                  secondaryDimension: 'region',
                                  secondaryValue: reg,
                                }
                          );
                        }}
                        className={`py-2 px-2.5 text-right font-mono tabular-nums cursor-pointer transition-colors hover:bg-teal-50/60 ${
                          isSelected ? 'ring-1 ring-inset ring-slate-900 font-semibold' : ''
                        } ${cell.profit < 0 && metric !== 'sales' ? 'text-red-700' : ''}`}
                      >
                        {formatCellValue(cell)}
                      </td>
                    );
                  })}

                  <td
                    className={`py-2 pl-3 text-right font-mono tabular-nums border-l border-slate-200 ${
                      row.total.profit < 0 && metric !== 'sales' ? 'text-red-700' : 'text-slate-900'
                    }`}
                  >
                    {formatCellValue(row.total)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold text-slate-900">
              <td className="py-2.5 pr-3">Grand Total</td>
              {regions.map((reg) => {
                const cell = columnTotals[reg];
                return (
                  <td
                    key={reg}
                    className={`py-2.5 px-2.5 text-right font-mono tabular-nums ${
                      cell.profit < 0 && metric !== 'sales' ? 'text-red-700' : ''
                    }`}
                  >
                    {formatCellValue(cell)}
                  </td>
                );
              })}
              <td className="py-2.5 pl-3 text-right font-mono tabular-nums border-l border-slate-200">
                {formatCellValue(grandTotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
