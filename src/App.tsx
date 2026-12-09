/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AlertCircle,
  Download,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { KpiStrip } from './components/KpiStrip';
import { OrderInspectorDrawer } from './components/OrderInspectorDrawer';
import { SlicerSidebar } from './components/SlicerSidebar';
import { OrdersPage } from './components/pages/OrdersPage';
import { OverviewPage } from './components/pages/OverviewPage';
import { ProductsPage } from './components/pages/ProductsPage';
import { RegionsPage } from './components/pages/RegionsPage';
import {
  CrossFilter,
  DatasetMetadata,
  ReportPage,
  SalesRecord,
  SlicerState,
} from './types/sales';
import {
  applyAllFilters,
  applySlicers,
  computeKpis,
  createDefaultSlicers,
  getUniqueMetadataValues,
  hasActiveSlicers,
} from './utils/biEngine';
import { exportSalesToCsv, parseSalesCsv } from './utils/csvParser';

const DEFAULT_CSV_URL = '/assets/aistudio/sales_data_0a629d49.csv';

const REPORT_PAGES: { id: ReportPage; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'products', label: 'Products' },
  { id: 'regions', label: 'Regions' },
  { id: 'orders', label: 'Orders' },
];

export default function App() {
  const [records, setRecords] = useState<SalesRecord[]>([]);
  const [datasetMeta, setDatasetMeta] = useState<DatasetMetadata | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activePage, setActivePage] = useState<ReportPage>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [slicers, setSlicers] = useState<SlicerState>(() => createDefaultSlicers());
  const [crossFilter, setCrossFilter] = useState<CrossFilter>(null);
  const [inspectedOrder, setInspectedOrder] = useState<SalesRecord | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadCsvText = (rawText: string, fileName: string, isDefault: boolean) => {
    const result = parseSalesCsv(rawText);
    if (result.error) {
      setErrorMsg(result.error);
      return false;
    }

    const meta = getUniqueMetadataValues(result.records);
    setRecords(result.records);
    setDatasetMeta({
      fileName,
      isDefault,
      rowCount: result.records.length,
      minDate: meta.minDate,
      maxDate: meta.maxDate,
      loadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    setSlicers(createDefaultSlicers(meta.minDate, meta.maxDate));
    setCrossFilter(null);
    setErrorMsg(null);
    return true;
  };

  const loadDefaultDataset = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const response = await fetch(DEFAULT_CSV_URL);
      if (!response.ok) {
        throw new Error(`Unable to load sales dataset (${response.status}).`);
      }
      const text = await response.text();
      loadCsvText(text, 'sales_data_0a629d49.csv', true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load default CSV dataset.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadDefaultDataset();
  }, []);

  const options = useMemo(() => getUniqueMetadataValues(records), [records]);

  const slicedRecords = useMemo(() => applySlicers(records, slicers), [records, slicers]);

  const filteredRecords = useMemo(
    () => applyAllFilters(records, slicers, crossFilter),
    [records, slicers, crossFilter]
  );

  const kpis = useMemo(
    () => computeKpis(filteredRecords, records),
    [filteredRecords, records]
  );

  const slicerCounts = useMemo(() => {
    const byRegion: Record<string, number> = {};
    const bySegment: Record<string, number> = {};
    const byCategory: Record<string, number> = {};
    const byDiscountTier: Record<string, number> = {};

    for (const r of records) {
      byRegion[r.region] = (byRegion[r.region] ?? 0) + 1;
      bySegment[r.customerSegment] = (bySegment[r.customerSegment] ?? 0) + 1;
      byCategory[r.category] = (byCategory[r.category] ?? 0) + 1;
      byDiscountTier[r.discountTier] = (byDiscountTier[r.discountTier] ?? 0) + 1;
    }

    return {
      filteredCount: filteredRecords.length,
      totalCount: records.length,
      byRegion,
      bySegment,
      byCategory,
      byDiscountTier,
    };
  }, [records, filteredRecords.length]);

  const anyFilterActive =
    crossFilter !== null ||
    hasActiveSlicers(slicers, options.minDate, options.maxDate);

  const handleResetAll = () => {
    setSlicers(createDefaultSlicers(options.minDate, options.maxDate));
    setCrossFilter(null);
  };

  const handleCsvUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      loadCsvText(text, file.name, false);
    } catch {
      setErrorMsg('Could not read the selected file. Please choose a valid UTF-8 CSV.');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportCsv = () => {
    const baseName = datasetMeta?.fileName.replace(/\.csv$/i, '') || 'sales_data';
    exportSalesToCsv(filteredRecords, `${baseName}_filtered.csv`);
  };

  const handleToggleCrossFilter = (next: CrossFilter) => {
    setCrossFilter(next);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] text-slate-900">
      {/* Top Bar Contract: Brand wordmark — 4 single-line report links — Primary Export/Import */}
      <header className="h-14 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-8 shrink-0 sticky top-0 z-30">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActivePage('overview');
          }}
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Sales Intelligence Studio
        </a>

        <nav
          aria-label="Report Pages"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {REPORT_PAGES.map((tab) => {
            const active = activePage === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivePage(tab.id)}
                className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-teal-700 text-slate-900 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredRecords.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </header>

      {/* Workspace Body */}
      <div className="flex flex-1 min-h-0">
        {/* Left Collapsible Slicer Rail */}
        <SlicerSidebar
          isOpen={isSidebarOpen}
          onCloseMobile={() => setIsSidebarOpen(false)}
          slicers={slicers}
          onChange={setSlicers}
          onResetAll={handleResetAll}
          options={options}
          counts={slicerCounts}
          hasAnyFilter={anyFilterActive}
        />

        {/* Main Report Canvas */}
        <main className="flex-1 min-w-0 flex flex-col">
          {/* Canvas Sub-Toolbar (Workspace Controls & Metadata) */}
          <div className="bg-white/80 backdrop-blur-xs border-b border-slate-200 px-4 lg:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setIsSidebarOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isSidebarOpen ? (
                  <PanelLeftClose className="w-3.5 h-3.5 text-slate-500" />
                ) : (
                  <PanelLeftOpen className="w-3.5 h-3.5 text-teal-700" />
                )}
                <span>{isSidebarOpen ? 'Hide Slicers' : 'Show Slicers'}</span>
              </button>

              {datasetMeta && (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">{datasetMeta.fileName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{datasetMeta.rowCount} orders</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums hidden sm:inline">
                    {datasetMeta.minDate} to {datasetMeta.maxDate}
                  </span>
                  {!datasetMeta.isDefault && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => void loadDefaultDataset()}
                        className="text-teal-700 font-medium hover:underline cursor-pointer"
                      >
                        Restore Default
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Active Cross-Filter / Reset Controls */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {crossFilter && (
                <button
                  type="button"
                  onClick={() => setCrossFilter(null)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-900 text-white rounded text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <span>Cross-Filter: {crossFilter.label}</span>
                  <X className="w-3 h-3" />
                </button>
              )}

              {anyFilterActive && (
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded hover:bg-teal-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* Mobile Page Switcher */}
          <div className="md:hidden bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-1 overflow-x-auto">
            {REPORT_PAGES.map((tab) => {
              const active = activePage === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivePage(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                    active ? 'bg-teal-700 text-white' : 'text-slate-600 bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div className="mx-4 lg:mx-5 mt-4 p-3.5 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between gap-3 text-xs text-red-900">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-red-700 hover:text-red-900 font-medium cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Main Report Content */}
          <div className="p-4 lg:p-5 space-y-4 flex-1">
            {isLoading ? (
              <div className="space-y-4" aria-busy="true">
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-[104px] bg-white border border-slate-200 rounded-lg p-4 animate-pulse"
                    >
                      <div className="h-3 w-20 bg-slate-200 rounded mb-3" />
                      <div className="h-6 w-28 bg-slate-200 rounded mb-2" />
                      <div className="h-3 w-24 bg-slate-100 rounded" />
                    </div>
                  ))}
                </div>
                <div className="h-[310px] bg-white border border-slate-200 rounded-lg animate-pulse" />
              </div>
            ) : records.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
                <h2 className="text-base font-semibold text-slate-900 mb-1">
                  No Sales Dataset Loaded
                </h2>
                <p className="text-xs text-slate-500 mb-4">
                  Import a CSV sales sheet or reload the default dataset to begin analysis.
                </p>
                <button
                  type="button"
                  onClick={() => void loadDefaultDataset()}
                  className="px-4 py-2 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 cursor-pointer"
                >
                  Load Default Dataset
                </button>
              </div>
            ) : (
              <>
                <KpiStrip kpis={kpis} totalDatasetCount={records.length} />

                {filteredRecords.length === 0 && slicedRecords.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
                    <h2 className="text-sm font-semibold text-slate-900 mb-1">
                      No orders match your active slicers
                    </h2>
                    <p className="text-xs text-slate-500 mb-4">
                      Try widening the date range or resetting your region, segment, or category filters.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetAll}
                      className="px-4 py-2 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 cursor-pointer"
                    >
                      Reset All Filters
                    </button>
                  </div>
                ) : (
                  <>
                    {activePage === 'overview' && (
                      <OverviewPage
                        allRecords={records}
                        slicers={slicers}
                        crossFilter={crossFilter}
                        onToggleCrossFilter={handleToggleCrossFilter}
                      />
                    )}
                    {activePage === 'products' && (
                      <ProductsPage
                        allRecords={records}
                        filteredRecords={filteredRecords}
                        slicers={slicers}
                        crossFilter={crossFilter}
                        onToggleCrossFilter={handleToggleCrossFilter}
                        onSelectOrder={setInspectedOrder}
                      />
                    )}
                    {activePage === 'regions' && (
                      <RegionsPage
                        allRecords={records}
                        regionsList={options.regions}
                        slicers={slicers}
                        crossFilter={crossFilter}
                        onToggleCrossFilter={handleToggleCrossFilter}
                      />
                    )}
                    {activePage === 'orders' && (
                      <OrdersPage
                        records={filteredRecords}
                        onSelectOrder={setInspectedOrder}
                      />
                    )}
                  </>
                )}
              </>
            )}
          </div>

          {/* Power BI Style Bottom Page Tabs Footer */}
          <footer className="bg-white border-t border-slate-200 px-4 lg:px-5 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-1" role="tablist" aria-label="Report Canvas Pages">
              {REPORT_PAGES.map((tab) => {
                const active = activePage === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActivePage(tab.id)}
                    className={`px-3 py-1.5 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="text-slate-500 font-mono tabular-nums">
              Showing {filteredRecords.length} of {records.length} records
            </div>
          </footer>
        </main>
      </div>

      {/* Order Detail Slide-Over Inspector */}
      <OrderInspectorDrawer
        order={inspectedOrder}
        onClose={() => setInspectedOrder(null)}
      />
    </div>
  );
}
