import {
  AnalyticsSummary,
  BusinessStory,
  EmployeeRecord,
  FilterState,
  REQUIRED_COLUMNS,
} from '../types/hr';

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadFilteredCsv(records: EmployeeRecord[], filters: FilterState) {
  const headers = [...REQUIRED_COLUMNS];
  const lines = [headers.join(',')];

  for (const r of records) {
    const row = headers.map((col) => escapeCsvCell(r[col]));
    lines.push(row.join(','));
  }

  const csvContent = lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  const suffixParts = [
    filters.department !== 'All' ? filters.department : null,
    filters.jobLevel !== 'All' ? filters.jobLevel : null,
    filters.location !== 'All' ? filters.location : null,
  ]
    .filter(Boolean)
    .map((s) => s!.toLowerCase().replace(/[^a-z0-9]+/g, '_'));

  const filename =
    suffixParts.length > 0
      ? `attritionlens_filtered_${suffixParts.join('_')}.csv`
      : 'attritionlens_filtered_all.csv';

  triggerDownload(blob, filename);
}

export function downloadBusinessStoryTxt(
  summary: AnalyticsSummary,
  story: BusinessStory,
  filters: FilterState,
  datasetSource: string
) {
  const filterDesc = [
    `Department: ${filters.department}`,
    `Job Level: ${filters.jobLevel}`,
    `Location: ${filters.location}`,
  ].join(' | ');

  const lines: string[] = [
    '========================================================================',
    'ATTRITIONLENS: HR ATTRITION STORY DESK — EXECUTIVE BRIEF',
    '========================================================================',
    `Source Dataset : ${datasetSource}`,
    `Active Filters : ${filterDesc}`,
    `Exit Period    : ${summary.dateRangeLabel}`,
    `Generated On   : ${new Date().toISOString().slice(0, 10)}`,
    '',
    '1. KEY PERFORMANCE INDICATORS',
    '------------------------------------------------------------------------',
    `Total Headcount                    : ${summary.totalHeadcount.toLocaleString()}`,
    `Total Employee Exits               : ${summary.totalExits.toLocaleString()}`,
    `Overall Attrition Rate             : ${summary.attritionRate.toFixed(2)}%`,
    `Average Tenure of Employees Left   : ${summary.avgTenureExits !== null ? `${summary.avgTenureExits.toFixed(2)} years` : 'N/A'}`,
    `Voluntary Exits (Exit_Type)        : ${summary.voluntaryExits.toLocaleString()} (${summary.voluntaryShareOfExits.toFixed(2)}% of exits)`,
    `Involuntary Exits (Exit_Type)      : ${summary.involuntaryExits.toLocaleString()} (${summary.involuntaryShareOfExits.toFixed(2)}% of exits)`,
    '',
    '2. CONTEXT',
    '------------------------------------------------------------------------',
    story.contextHeadline,
    story.contextBody,
    '',
    '3. KEY INSIGHTS (BUSINESS QUESTIONS)',
    '------------------------------------------------------------------------',
    ...story.questions.flatMap((q) => [
      `${q.question} [${q.headlineMetric}]`,
      `   ${q.answer}`,
      '',
    ]),
    '4. RECOMMENDED HR ACTIONS (SUPPORTED BY DATASET)',
    '------------------------------------------------------------------------',
    ...story.recommendedActions.flatMap((a) => [
      `${a.priority}: ${a.title} (${a.evidenceMetric})`,
      `   Evidence : ${a.rationale}`,
      `   Action   : ${a.actionSteps}`,
      '',
    ]),
    '5. METHODOLOGY & GUARDRAILS',
    '------------------------------------------------------------------------',
    story.methodologyNote,
    '========================================================================',
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
  triggerDownload(blob, 'attritionlens_business_story.txt');
}
