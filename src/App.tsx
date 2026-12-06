import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  FilterX,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { AttritionCharts } from './components/AttritionCharts';
import { FactorMatrix } from './components/FactorMatrix';
import { StoryDesk } from './components/StoryDesk';
import { DatasetMetadata, EmployeeRecord, FilterState } from './types/hr';
import {
  computeAnalytics,
  filterRecords,
  generateBusinessStory,
  getFilterOptions,
} from './utils/attritionAnalytics';
import { loadDefaultDataset, parseUploadedFile } from './utils/datasetParser';
import { downloadBusinessStoryTxt, downloadFilteredCsv } from './utils/exportHelpers';

const INITIAL_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
};

export default function App() {
  const [records, setRecords] = useState<EmployeeRecord[]>([]);
  const [metadata, setMetadata] = useState<DatasetMetadata>({
    sourceName: 'Employee_Data (Default Bundled CSV)',
    isDefault: true,
    totalRecords: 0,
    columns: [],
    loadedAt: '',
  });
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const fetchDefaultData = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    setUploadNotice(null);
    try {
      const parsed = await loadDefaultDataset();
      setRecords(parsed.records);
      setMetadata({
        sourceName: 'Employee_Data (Bundled Default · 1,200 Records)',
        isDefault: true,
        totalRecords: parsed.records.length,
        columns: parsed.columns,
        loadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      setFilters(INITIAL_FILTERS);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to load the default HR attrition dataset.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDefaultData();
  }, []);

  const filterOptions = useMemo(() => getFilterOptions(records), [records]);

  const filteredRecords = useMemo(
    () => filterRecords(records, filters),
    [records, filters]
  );

  const summary = useMemo(() => computeAnalytics(filteredRecords), [filteredRecords]);

  const story = useMemo(
    () => generateBusinessStory(summary, filters),
    [summary, filters]
  );

  const hasActiveFilters =
    filters.department !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.location !== 'All';

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setIsLoading(true);
    setErrorMessage(null);
    setUploadNotice(null);

    try {
      const parsed = await parseUploadedFile(file);
      setRecords(parsed.records);
      setMetadata({
        sourceName: file.name,
        isDefault: false,
        totalRecords: parsed.records.length,
        columns: parsed.columns,
        loadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      setFilters(INITIAL_FILTERS);
      setUploadNotice(
        `Loaded ${parsed.records.length.toLocaleString()} employee records (${parsed.columns.length} columns) from ${file.name}.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to parse the uploaded file.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Hidden file input for Excel (.xlsx/.xls) and CSV uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Upload Excel or CSV employee dataset"
      />

      {/* Top Bar (3-zone contract: Wordmark — 4 nav links — 1 primary CTA) */}
      <header className="sticky top-0 z-30 border-b border-slate-800/40 bg-[#0F2544] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
          <a
            href="#overview"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            AttritionLens
          </a>

          <nav
            aria-label="Primary Sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-200"
          >
            <a
              href="#overview"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#charts"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Visualizations
            </a>
            <a
              href="#factors"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Factor Matrix
            </a>
            <a
              href="#story"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Story Desk
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={triggerFileUpload}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300 whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload Dataset</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Page Heading & Dataset Context */}
        <section id="overview" className="space-y-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#0F2544] sm:text-3xl [text-wrap:balance]">
                AttritionLens: HR Attrition Story Desk
              </h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 tabular-nums">
                <span>Source: {metadata.sourceName}</span>
                <span aria-hidden="true">·</span>
                <span>{metadata.totalRecords.toLocaleString()} total records</span>
                <span aria-hidden="true">·</span>
                <span>{metadata.columns.length || 21} columns</span>
                <span aria-hidden="true">·</span>
                <span>Exit window: {summary.dateRangeLabel}</span>
              </div>
            </div>

            {/* Dataset & Export Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={triggerFileUpload}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                <span>Import Excel / CSV</span>
              </button>

              {!metadata.isDefault && (
                <button
                  type="button"
                  onClick={fetchDefaultData}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                  <span>Reset to Default Data</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => downloadFilteredCsv(filteredRecords, filters)}
                disabled={isLoading || filteredRecords.length === 0}
                className="inline-flex items-center gap-2 rounded-lg border border-[#0F2544] bg-[#0F2544] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#17365D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download Filtered CSV</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadBusinessStoryTxt(summary, story, filters, metadata.sourceName)
                }
                disabled={isLoading || records.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download Story (.txt)</span>
              </button>
            </div>
          </div>

          {/* Alerts for upload success or validation errors */}
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Dataset Error</p>
                  <p className="text-xs text-red-800">{errorMessage}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-xs font-semibold text-red-700 hover:underline whitespace-nowrap shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {uploadNotice && !errorMessage && (
            <div
              role="status"
              className="flex items-center justify-between gap-4 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-medium text-teal-900"
            >
              <span>{uploadNotice}</span>
              <button
                type="button"
                onClick={() => setUploadNotice(null)}
                className="font-semibold text-teal-800 hover:underline whitespace-nowrap shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Filter Toolbar */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
              <div className="space-y-1.5">
                <label
                  htmlFor="filter-department"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Department
                </label>
                <select
                  id="filter-department"
                  value={filters.department}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, department: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                >
                  <option value="All">All Departments</option>
                  {filterOptions.departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="filter-job-level"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Job Level
                </label>
                <select
                  id="filter-job-level"
                  value={filters.jobLevel}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, jobLevel: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                >
                  <option value="All">All Job Levels</option>
                  {filterOptions.jobLevels.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="filter-location"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Location
                </label>
                <select
                  id="filter-location"
                  value={filters.location}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, location: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                >
                  <option value="All">All Locations</option>
                  {filterOptions.locations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <span className="text-xs text-slate-500 tabular-nums">
                  Showing {filteredRecords.length.toLocaleString()} of{' '}
                  {records.length.toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  disabled={!hasActiveFilters}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
                >
                  <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear Filters</span>
                </button>
              </div>
            </div>
          </div>

          {/* 4 KPI Cards */}
          {isLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* KPI 1: Total Headcount */}
              <article className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold text-slate-500">
                  Total Headcount
                </p>
                <p className="mt-2 font-mono-tabular text-3xl font-bold tracking-tight text-[#0F2544]">
                  {summary.totalHeadcount.toLocaleString()}
                </p>
                <p className="mt-2 text-xs text-slate-600 tabular-nums">
                  {summary.activeHeadcount.toLocaleString()} active employees retained
                </p>
              </article>

              {/* KPI 2: Total Employee Exits */}
              <article className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold text-slate-500">
                  Total Employee Exits
                </p>
                <p className="mt-2 font-mono-tabular text-3xl font-bold tracking-tight text-[#0F2544]">
                  {summary.totalExits.toLocaleString()}
                </p>
                <p className="mt-2 text-xs text-slate-600 tabular-nums">
                  {summary.voluntaryExits.toLocaleString()} voluntary ·{' '}
                  {summary.involuntaryExits.toLocaleString()} involuntary
                </p>
              </article>

              {/* KPI 3: Overall Attrition Rate */}
              <article className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold text-slate-500">
                  Overall Attrition Rate
                </p>
                <p className="mt-2 font-mono-tabular text-3xl font-bold tracking-tight text-teal-700">
                  {summary.attritionRate.toFixed(2)}%
                </p>
                <p className="mt-2 text-xs text-slate-600 tabular-nums">
                  {summary.voluntaryShareOfExits.toFixed(2)}% of exits are voluntary
                </p>
              </article>

              {/* KPI 4: Average Tenure of Employees Who Left */}
              <article className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold text-slate-500">
                  Avg Tenure of Employees Who Left
                </p>
                <p className="mt-2 font-mono-tabular text-3xl font-bold tracking-tight text-[#0F2544]">
                  {summary.avgTenureExits !== null
                    ? `${summary.avgTenureExits.toFixed(2)} yrs`
                    : '—'}
                </p>
                <p className="mt-2 text-xs text-slate-600 tabular-nums">
                  Active staff avg:{' '}
                  {summary.avgTenureActive !== null
                    ? `${summary.avgTenureActive.toFixed(2)} yrs`
                    : '—'}
                </p>
              </article>
            </div>
          )}
        </section>

        {/* Empty Filter State */}
        {!isLoading && filteredRecords.length === 0 && records.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">
              No employees match the active filter combination
            </h2>
            <p className="text-sm text-slate-600">
              Try clearing one or more filters (Department, Job Level, or Location) to inspect workforce attrition trends.
            </p>
            <div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F2544] px-4 py-2 text-xs font-semibold text-white hover:bg-[#17365D]"
              >
                <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Active Filters</span>
              </button>
            </div>
          </div>
        )}

        {/* Visualizations + Factor Matrix + Story Desk */}
        {!isLoading && filteredRecords.length > 0 && (
          <>
            <AttritionCharts summary={summary} />
            <FactorMatrix summary={summary} />
            <StoryDesk
              story={story}
              onDownloadStory={() =>
                downloadBusinessStoryTxt(summary, story, filters, metadata.sourceName)
              }
              disabled={filteredRecords.length === 0}
            />
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>AttritionLens: HR Attrition Story Desk · Client-Side Workforce Analytics</span>
          <span>
            Supports .xlsx, .xls & .csv · Employee IDs omitted from all visualisations
          </span>
        </div>
      </footer>
    </div>
  );
}
