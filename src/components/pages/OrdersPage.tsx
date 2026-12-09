import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SalesRecord } from '../../types/sales';
import { formatCurrency, formatPercent } from '../../utils/biEngine';

interface OrdersPageProps {
  records: SalesRecord[];
  onSelectOrder: (order: SalesRecord) => void;
}

type SortField = 'orderDate' | 'orderId' | 'product' | 'quantity' | 'discount' | 'sales' | 'profit' | 'marginPct';

export function OrdersPage({ records, onSelectOrder }: OrdersPageProps) {
  const [sortField, setSortField] = useState<SortField>('orderDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const sorted = useMemo(() => {
    const copy = [...records];
    copy.sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      let cmp = 0;
      if (typeof valA === 'number' && typeof valB === 'number') {
        cmp = valA - valB;
      } else {
        cmp = String(valA).localeCompare(String(valB));
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [records, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
    setPage(1);
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 text-slate-400" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-teal-700" />
    ) : (
      <ArrowDown className="w-3 h-3 text-teal-700" />
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg flex flex-col">
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Order Transaction Ledger</h3>
          <p className="text-xs text-slate-500">
            Click any row to inspect unit pricing, discount math, and net margin
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5 text-slate-600">
            <span>Rows</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="border border-slate-200 rounded px-2 py-1 text-xs font-mono bg-white text-slate-800"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </label>
          <span className="font-mono tabular-nums text-slate-500">
            {sorted.length} matching orders
          </span>
        </div>
      </div>

      {pageRows.length === 0 ? (
        <div className="py-16 text-center text-xs text-slate-500">
          No orders match your active slicers or cross-filters.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-2.5 pl-4 pr-2 text-left font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('orderId')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      Order ID {renderSortIcon('orderId')}
                    </button>
                  </th>
                  <th className="py-2.5 px-2 text-left font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('orderDate')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      Date {renderSortIcon('orderDate')}
                    </button>
                  </th>
                  <th className="py-2.5 px-2 text-left font-semibold">Region</th>
                  <th className="py-2.5 px-2 text-left font-semibold">Segment</th>
                  <th className="py-2.5 px-2 text-left font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('product')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      Product {renderSortIcon('product')}
                    </button>
                  </th>
                  <th className="py-2.5 px-2 text-right font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('quantity')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      Qty {renderSortIcon('quantity')}
                    </button>
                  </th>
                  <th className="py-2.5 px-2 text-right font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('discount')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      Disc {renderSortIcon('discount')}
                    </button>
                  </th>
                  <th className="py-2.5 px-2 text-right font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('sales')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      Sales {renderSortIcon('sales')}
                    </button>
                  </th>
                  <th className="py-2.5 px-2 text-right font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('profit')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      Profit {renderSortIcon('profit')}
                    </button>
                  </th>
                  <th className="py-2.5 pl-2 pr-4 text-right font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort('marginPct')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      Margin {renderSortIcon('marginPct')}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.map((r) => (
                  <tr
                    key={r.orderId}
                    onClick={() => onSelectOrder(r)}
                    className="hover:bg-teal-50/50 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                      {r.orderId}
                    </td>
                    <td className="py-2.5 px-2 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {r.orderDate}
                    </td>
                    <td className="py-2.5 px-2 text-slate-700 whitespace-nowrap">{r.region}</td>
                    <td className="py-2.5 px-2 text-slate-600 whitespace-nowrap">
                      {r.customerSegment}
                    </td>
                    <td className="py-2.5 px-2 text-slate-900">
                      <span className="font-medium">{r.product}</span>
                      <span className="text-slate-400 ml-1.5">· {r.subCategory}</span>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-700">
                      {r.quantity}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600">
                      {Math.round(r.discount * 100)}%
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums font-medium text-slate-900">
                      {formatCurrency(r.sales, 2)}
                    </td>
                    <td
                      className={`py-2.5 px-2 text-right font-mono tabular-nums font-medium ${
                        r.profit >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {formatCurrency(r.profit, 2)}
                    </td>
                    <td
                      className={`py-2.5 pl-2 pr-4 text-right font-mono tabular-nums ${
                        r.marginPct >= 10
                          ? 'text-emerald-700'
                          : r.marginPct >= 0
                            ? 'text-amber-700'
                            : 'text-red-700'
                      }`}
                    >
                      {formatPercent(r.marginPct)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span className="font-mono tabular-nums">
              Page {safePage} of {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 border border-slate-200 rounded bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 border border-slate-200 rounded bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
