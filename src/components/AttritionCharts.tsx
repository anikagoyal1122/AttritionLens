import React from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  ChartOptions,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { AnalyticsSummary } from '../types/hr';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler
);

const NAVY_DARK = '#0F2544';
const NAVY_MID = '#1E3A5F';
const NAVY_LIGHT = '#476B94';
const TEAL_PRIMARY = '#0D9488';
const TEAL_DARK = '#0F766E';
const TEAL_SOFT = 'rgba(13, 148, 136, 0.14)';
const SLATE_GRID = 'rgba(148, 163, 184, 0.18)';
const SLATE_TEXT = '#475569';

interface AttritionChartsProps {
  summary: AnalyticsSummary;
}

function EmptyChartPlaceholder({ message }: { message: string }) {
  return (
    <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-6 text-center">
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}

export const AttritionCharts: React.FC<AttritionChartsProps> = ({ summary }) => {
  const commonFont = {
    family: '"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif',
  };

  // 1. Department-wise attrition rate (Bar)
  const deptData = {
    labels: summary.departmentStats.map((d) => d.label),
    datasets: [
      {
        label: 'Attrition Rate (%)',
        data: summary.departmentStats.map((d) => d.attritionRate),
        backgroundColor: summary.departmentStats.map((d, idx) =>
          idx === 0 && d.attritionRate > 0 ? TEAL_PRIMARY : NAVY_MID
        ),
        borderRadius: 6,
        maxBarThickness: 44,
      },
    ],
  };

  const deptOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: NAVY_DARK,
        padding: 10,
        titleFont: { ...commonFont, weight: 'bold' },
        bodyFont: commonFont,
        callbacks: {
          label: (ctx) => {
            const item = summary.departmentStats[ctx.dataIndex];
            return ` Attrition: ${item.attritionRate.toFixed(2)}% (${item.exits} exits / ${item.headcount} staff)`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: SLATE_TEXT, font: { ...commonFont, size: 11 } },
      },
      y: {
        beginAtZero: true,
        suggestedMax: 45,
        grid: { color: SLATE_GRID },
        ticks: {
          color: SLATE_TEXT,
          font: { ...commonFont, size: 11 },
          callback: (val) => `${val}%`,
        },
      },
    },
  };

  // 2. Voluntary vs involuntary exits (Doughnut)
  const exitTypeLabels: string[] = ['Voluntary', 'Involuntary'];
  const exitTypeValues: number[] = [summary.voluntaryExits, summary.involuntaryExits];
  const exitTypeColors: string[] = [TEAL_PRIMARY, NAVY_MID];

  if (summary.unspecifiedExitType > 0) {
    exitTypeLabels.push('Unspecified');
    exitTypeValues.push(summary.unspecifiedExitType);
    exitTypeColors.push('#94A3B8');
  }

  const exitTypeData = {
    labels: exitTypeLabels,
    datasets: [
      {
        data: exitTypeValues,
        backgroundColor: exitTypeColors,
        borderColor: '#FFFFFF',
        borderWidth: 3,
        hoverOffset: 4,
      },
    ],
  };

  const exitTypeOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '64%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: NAVY_DARK,
          padding: 16,
          usePointStyle: true,
          pointStyle: 'circle',
          font: { ...commonFont, size: 12 },
        },
      },
      tooltip: {
        backgroundColor: NAVY_DARK,
        padding: 10,
        bodyFont: commonFont,
        callbacks: {
          label: (ctx) => {
            const count = Number(ctx.raw) || 0;
            const pct = summary.totalExits > 0 ? ((count / summary.totalExits) * 100).toFixed(2) : '0.00';
            return ` ${ctx.label}: ${count} exits (${pct}%)`;
          },
        },
      },
    },
  };

  // 3. Monthly employee exits (Line)
  const monthlyData = {
    labels: summary.monthlyExits.map((m) => m.label),
    datasets: [
      {
        label: 'Monthly Exits',
        data: summary.monthlyExits.map((m) => m.totalExits),
        borderColor: TEAL_PRIMARY,
        backgroundColor: TEAL_SOFT,
        borderWidth: 2.5,
        pointBackgroundColor: NAVY_DARK,
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
        tension: 0.25,
        fill: true,
      },
    ],
  };

  const monthlyOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: NAVY_DARK,
        padding: 10,
        bodyFont: commonFont,
        callbacks: {
          label: (ctx) => {
            const m = summary.monthlyExits[ctx.dataIndex];
            return [
              ` Total Exits: ${m.totalExits}`,
              ` Voluntary: ${m.voluntaryExits} · Involuntary: ${m.involuntaryExits}`,
            ];
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: SLATE_TEXT, font: { ...commonFont, size: 11 } },
      },
      y: {
        beginAtZero: true,
        grid: { color: SLATE_GRID },
        ticks: {
          precision: 0,
          color: SLATE_TEXT,
          font: { ...commonFont, size: 11 },
        },
      },
    },
  };

  // 4. Job-level attrition analysis (Bar)
  const highestLevelRate = Math.max(...summary.jobLevelStats.map((j) => j.attritionRate), 0);
  const jobLevelData = {
    labels: summary.jobLevelStats.map((j) => j.label),
    datasets: [
      {
        label: 'Attrition Rate (%)',
        data: summary.jobLevelStats.map((j) => j.attritionRate),
        backgroundColor: summary.jobLevelStats.map((j) =>
          j.attritionRate === highestLevelRate && j.attritionRate > 0 ? TEAL_DARK : NAVY_MID
        ),
        borderRadius: 6,
        maxBarThickness: 48,
      },
    ],
  };

  const jobLevelOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: NAVY_DARK,
        padding: 10,
        bodyFont: commonFont,
        callbacks: {
          label: (ctx) => {
            const item = summary.jobLevelStats[ctx.dataIndex];
            return ` Attrition: ${item.attritionRate.toFixed(2)}% (${item.exits} exits / ${item.headcount} staff)`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: SLATE_TEXT, font: { ...commonFont, size: 11 } },
      },
      y: {
        beginAtZero: true,
        suggestedMax: 40,
        grid: { color: SLATE_GRID },
        ticks: {
          color: SLATE_TEXT,
          font: { ...commonFont, size: 11 },
          callback: (val) => `${val}%`,
        },
      },
    },
  };

  // 5. Exit reasons analysis (Horizontal Bar)
  const reasonData = {
    labels: summary.exitReasonStats.map((r) => r.reason),
    datasets: [
      {
        label: 'Exits',
        data: summary.exitReasonStats.map((r) => r.count),
        backgroundColor: summary.exitReasonStats.map((_, idx) =>
          idx < 3 ? TEAL_PRIMARY : NAVY_LIGHT
        ),
        borderRadius: 6,
        maxBarThickness: 28,
      },
    ],
  };

  const reasonOptions: ChartOptions<'bar'> = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: NAVY_DARK,
        padding: 10,
        bodyFont: commonFont,
        callbacks: {
          label: (ctx) => {
            const item = summary.exitReasonStats[ctx.dataIndex];
            return ` ${item.count} exits (${item.shareOfExits.toFixed(2)}% of total exits)`;
          },
        },
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        grid: { color: SLATE_GRID },
        ticks: {
          precision: 0,
          color: SLATE_TEXT,
          font: { ...commonFont, size: 11 },
        },
      },
      y: {
        grid: { display: false },
        ticks: { color: NAVY_DARK, font: { ...commonFont, size: 11 } },
      },
    },
  };

  // 6. Overtime and attrition comparison (Bar)
  const overtimeData = {
    labels: ['Overtime: Yes', 'Overtime: No'],
    datasets: [
      {
        label: 'Attrition Rate (%)',
        data: [summary.factors.overtimeYesRate, summary.factors.overtimeNoRate],
        backgroundColor: [TEAL_PRIMARY, NAVY_MID],
        borderRadius: 6,
        maxBarThickness: 64,
      },
    ],
  };

  const overtimeOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: NAVY_DARK,
        padding: 10,
        bodyFont: commonFont,
        callbacks: {
          label: (ctx) => {
            const isYes = ctx.dataIndex === 0;
            const rate = isYes ? summary.factors.overtimeYesRate : summary.factors.overtimeNoRate;
            const exits = isYes ? summary.factors.overtimeYesExits : summary.factors.overtimeNoExits;
            const total = isYes ? summary.factors.overtimeYesCount : summary.factors.overtimeNoCount;
            return ` Attrition: ${rate.toFixed(2)}% (${exits} exits / ${total} staff)`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: NAVY_DARK, font: { ...commonFont, size: 12, weight: 'bold' } },
      },
      y: {
        beginAtZero: true,
        suggestedMax: 45,
        grid: { color: SLATE_GRID },
        ticks: {
          color: SLATE_TEXT,
          font: { ...commonFont, size: 11 },
          callback: (val) => `${val}%`,
        },
      },
    },
  };

  return (
    <section id="charts" aria-label="Attrition Visualizations" className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Attrition Patterns & Drivers
          </h2>
          <p className="text-sm text-slate-600">
            Six synchronized perspectives across departments, exit types, monthly trends, hierarchy, reasons, and overtime.
          </p>
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          Teal highlights peak attrition segments · Hover any chart for exact counts
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Department-wise attrition rate */}
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Department-Wise Attrition Rate
              </h3>
              <p className="text-xs text-slate-500">
                Exits divided by department headcount (%)
              </p>
            </div>
            {summary.departmentStats[0] && (
              <span className="text-xs font-medium text-teal-700 tabular-nums whitespace-nowrap shrink-0">
                Peak: {summary.departmentStats[0].label} ({summary.departmentStats[0].attritionRate.toFixed(2)}%)
              </span>
            )}
          </div>
          {summary.departmentStats.length > 0 ? (
            <div className="h-64">
              <Bar data={deptData} options={deptOptions} />
            </div>
          ) : (
            <EmptyChartPlaceholder message="No department records in current selection." />
          )}
        </article>

        {/* 2. Voluntary vs involuntary exits */}
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Voluntary vs Involuntary Exits
              </h3>
              <p className="text-xs text-slate-500">
                Exit composition derived from Exit_Type
              </p>
            </div>
            <span className="text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap shrink-0">
              {summary.totalExits > 0
                ? `${summary.voluntaryShareOfExits.toFixed(2)}% Voluntary`
                : '0 Exits'}
            </span>
          </div>
          {summary.totalExits > 0 ? (
            <div className="relative h-64">
              <Doughnut data={exitTypeData} options={exitTypeOptions} />
            </div>
          ) : (
            <EmptyChartPlaceholder message="No exits recorded in the current filter selection." />
          )}
        </article>

        {/* 3. Monthly employee exits */}
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Monthly Employee Exits
              </h3>
              <p className="text-xs text-slate-500">
                Chronological exit volume by Exit_Date ({summary.dateRangeLabel})
              </p>
            </div>
            <span className="text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap shrink-0">
              {summary.monthlyExits.length} months tracked
            </span>
          </div>
          {summary.monthlyExits.length > 0 ? (
            <div className="h-64">
              <Line data={monthlyData} options={monthlyOptions} />
            </div>
          ) : (
            <EmptyChartPlaceholder message="No dated exits available for the selected filters." />
          )}
        </article>

        {/* 4. Job-level attrition analysis */}
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Job-Level Attrition Analysis
              </h3>
              <p className="text-xs text-slate-500">
                Attrition rate across seniority tiers (L1 to L4)
              </p>
            </div>
            {summary.jobLevelStats.length > 0 && (
              <span className="text-xs font-medium text-teal-700 tabular-nums whitespace-nowrap shrink-0">
                {summary.jobLevelStats.length} levels
              </span>
            )}
          </div>
          {summary.jobLevelStats.length > 0 ? (
            <div className="h-64">
              <Bar data={jobLevelData} options={jobLevelOptions} />
            </div>
          ) : (
            <EmptyChartPlaceholder message="No job level records in current selection." />
          )}
        </article>

        {/* 5. Exit reasons analysis */}
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Exit Reasons Analysis
              </h3>
              <p className="text-xs text-slate-500">
                Reported Exit_Reason counts among departing employees
              </p>
            </div>
            {summary.exitReasonStats[0] && (
              <span className="text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap shrink-0">
                Top: {summary.exitReasonStats[0].reason} ({summary.exitReasonStats[0].count})
              </span>
            )}
          </div>
          {summary.exitReasonStats.length > 0 ? (
            <div className="h-64">
              <Bar data={reasonData} options={reasonOptions} />
            </div>
          ) : (
            <EmptyChartPlaceholder message="No exit reasons recorded for the current filter selection." />
          )}
        </article>

        {/* 6. Overtime and attrition comparison */}
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Overtime & Attrition Comparison
              </h3>
              <p className="text-xs text-slate-500">
                Attrition rate for employees logging overtime vs standard hours
              </p>
            </div>
            <span className="text-xs font-medium text-teal-700 tabular-nums whitespace-nowrap shrink-0">
              {summary.factors.overtimeYesRate.toFixed(2)}% vs {summary.factors.overtimeNoRate.toFixed(2)}%
            </span>
          </div>
          {summary.totalHeadcount > 0 ? (
            <div className="h-64">
              <Bar data={overtimeData} options={overtimeOptions} />
            </div>
          ) : (
            <EmptyChartPlaceholder message="No records in current selection." />
          )}
        </article>
      </div>
    </section>
  );
};
