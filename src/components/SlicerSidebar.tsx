import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { SlicerState } from '../types/sales';

interface SlicerSidebarProps {
  isOpen: boolean;
  onCloseMobile: () => void;
  slicers: SlicerState;
  onChange: (next: SlicerState) => void;
  onResetAll: () => void;
  options: {
    years: string[];
    regions: string[];
    segments: string[];
    categories: string[];
    subCategories: string[];
    discountTiers: string[];
    minDate: string;
    maxDate: string;
  };
  counts: {
    filteredCount: number;
    totalCount: number;
    byRegion: Record<string, number>;
    bySegment: Record<string, number>;
    byCategory: Record<string, number>;
    byDiscountTier: Record<string, number>;
  };
  hasAnyFilter: boolean;
}

function toggleArrayItem(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function SlicerSidebar({
  isOpen,
  onCloseMobile,
  slicers,
  onChange,
  onResetAll,
  options,
  counts,
  hasAnyFilter,
}: SlicerSidebarProps) {
  if (!isOpen) return null;

  return (
    <aside
      aria-label="Report Filters and Slicers"
      className="w-[264px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-full overflow-y-auto select-none"
    >
      {/* Slicer Header */}
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 sticky top-0 bg-white z-10">
        <div className="flex items-center gap-2 min-w-0">
          <SlidersHorizontal className="w-4 h-4 text-teal-700 shrink-0" />
          <h2 className="text-sm font-semibold text-slate-900 truncate">Filters &amp; Slicers</h2>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {hasAnyFilter && (
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-teal-800 hover:bg-teal-50 rounded transition-colors whitespace-nowrap"
              title="Clear all slicers and cross-filters"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1 text-slate-500 hover:text-slate-900 rounded"
            aria-label="Close filters panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Active Row Count Summary */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
        <span>Active Orders</span>
        <span className="font-mono tabular-nums font-semibold text-slate-900">
          {counts.filteredCount} / {counts.totalCount}
        </span>
      </div>

      <div className="p-4 space-y-5 text-xs">
        {/* Search */}
        <div>
          <label htmlFor="slicer-search" className="block font-semibold text-slate-700 mb-1.5">
            Search Order or Product
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="slicer-search"
              type="text"
              value={slicers.searchQuery}
              onChange={(e) => onChange({ ...slicers, searchQuery: e.target.value })}
              placeholder="ORD-0321, Laptop..."
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700"
            />
            {slicers.searchQuery && (
              <button
                type="button"
                onClick={() => onChange({ ...slicers, searchQuery: '' })}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Year Slicer */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-semibold text-slate-700">Fiscal Year</span>
            {slicers.years.length > 0 && (
              <button
                type="button"
                onClick={() => onChange({ ...slicers, years: [] })}
                className="text-[11px] text-teal-700 hover:underline"
              >
                All
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => onChange({ ...slicers, years: [] })}
              className={`py-1 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                slicers.years.length === 0
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
            {options.years.map((yr) => {
              const active = slicers.years.includes(yr);
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...slicers,
                      years: active && slicers.years.length === 1 ? [] : [yr],
                    })
                  }
                  className={`py-1 px-2 text-xs font-mono tabular-nums font-medium rounded transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {yr}
                </button>
              );
            })}
          </div>
        </div>

        {/* Date Range */}
        <div>
          <span className="block font-semibold text-slate-700 mb-1.5">Order Date Window</span>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="date-from" className="block text-[11px] text-slate-500 mb-0.5">
                From
              </label>
              <input
                id="date-from"
                type="date"
                value={slicers.dateFrom}
                min={options.minDate}
                max={slicers.dateTo || options.maxDate}
                onChange={(e) => onChange({ ...slicers, dateFrom: e.target.value })}
                className="w-full px-1.5 py-1 text-[11px] font-mono tabular-nums border border-slate-200 rounded bg-white text-slate-800 focus:outline-none focus:border-teal-700"
              />
            </div>
            <div>
              <label htmlFor="date-to" className="block text-[11px] text-slate-500 mb-0.5">
                To
              </label>
              <input
                id="date-to"
                type="date"
                value={slicers.dateTo}
                min={slicers.dateFrom || options.minDate}
                max={options.maxDate}
                onChange={(e) => onChange({ ...slicers, dateTo: e.target.value })}
                className="w-full px-1.5 py-1 text-[11px] font-mono tabular-nums border border-slate-200 rounded bg-white text-slate-800 focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>
        </div>

        <hr className="border-slate-200" />

        {/* Region Slicer */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-semibold text-slate-700">Region</span>
            {slicers.regions.length > 0 && (
              <button
                type="button"
                onClick={() => onChange({ ...slicers, regions: [] })}
                className="text-[11px] text-teal-700 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          <div className="space-y-1">
            {options.regions.map((region) => {
              const checked = slicers.regions.includes(region);
              return (
                <label
                  key={region}
                  className="flex items-center justify-between px-2 py-1 rounded hover:bg-slate-50 cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-slate-700">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        onChange({
                          ...slicers,
                          regions: toggleArrayItem(slicers.regions, region),
                        })
                      }
                      className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                    />
                    <span className={checked ? 'font-medium text-slate-900' : ''}>{region}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-400">
                    {counts.byRegion[region] ?? 0}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Customer Segment Slicer */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-semibold text-slate-700">Customer Segment</span>
            {slicers.segments.length > 0 && (
              <button
                type="button"
                onClick={() => onChange({ ...slicers, segments: [] })}
                className="text-[11px] text-teal-700 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          <div className="space-y-1">
            {options.segments.map((seg) => {
              const checked = slicers.segments.includes(seg);
              return (
                <label
                  key={seg}
                  className="flex items-center justify-between px-2 py-1 rounded hover:bg-slate-50 cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-slate-700">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        onChange({
                          ...slicers,
                          segments: toggleArrayItem(slicers.segments, seg),
                        })
                      }
                      className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                    />
                    <span className={checked ? 'font-medium text-slate-900' : ''}>{seg}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-400">
                    {counts.bySegment[seg] ?? 0}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Category Slicer */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-semibold text-slate-700">Category</span>
            {slicers.categories.length > 0 && (
              <button
                type="button"
                onClick={() => onChange({ ...slicers, categories: [] })}
                className="text-[11px] text-teal-700 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          <div className="space-y-1">
            {options.categories.map((cat) => {
              const checked = slicers.categories.includes(cat);
              return (
                <label
                  key={cat}
                  className="flex items-center justify-between px-2 py-1 rounded hover:bg-slate-50 cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-slate-700">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        onChange({
                          ...slicers,
                          categories: toggleArrayItem(slicers.categories, cat),
                        })
                      }
                      className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                    />
                    <span className={checked ? 'font-medium text-slate-900' : ''}>{cat}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-400">
                    {counts.byCategory[cat] ?? 0}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Discount Tier Slicer */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-semibold text-slate-700">Discount Tier</span>
            {slicers.discountTiers.length > 0 && (
              <button
                type="button"
                onClick={() => onChange({ ...slicers, discountTiers: [] })}
                className="text-[11px] text-teal-700 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {options.discountTiers.map((tier) => {
              const active = slicers.discountTiers.includes(tier);
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...slicers,
                      discountTiers: toggleArrayItem(slicers.discountTiers, tier),
                    })
                  }
                  className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-teal-700 border-teal-700 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {tier}
                </button>
              );
            })}
          </div>
        </div>

        <hr className="border-slate-200" />

        {/* Margin Exception Toggle */}
        <label className="flex items-center justify-between gap-2 px-2 py-2 rounded-md border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100 transition-colors">
          <div>
            <div className="font-medium text-slate-900">Loss-Making Only</div>
            <div className="text-[11px] text-slate-500">Show orders with Profit &lt; $0</div>
          </div>
          <input
            type="checkbox"
            checked={slicers.lossMakingOnly}
            onChange={(e) => onChange({ ...slicers, lossMakingOnly: e.target.checked })}
            className="rounded border-slate-300 text-red-600 focus:ring-red-600"
          />
        </label>
      </div>
    </aside>
  );
}
