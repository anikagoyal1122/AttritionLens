import {
  AnalyticsSummary,
  BusinessStory,
  EmployeeRecord,
  ExitReasonMetric,
  FilterState,
  GroupAttritionMetric,
  MonthlyExitMetric,
  RecommendedAction,
  StoryQuestionAnswer,
} from '../types/hr';

const JOB_LEVEL_ORDER: Record<string, number> = {
  'L1 Entry': 1,
  'L2 Executive': 2,
  'L3 Manager': 3,
  'L4 Senior Manager': 4,
};

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatMonthLabel(monthKey: string): string {
  const match = monthKey.match(/^(\d{4})-(\d{2})$/);
  if (!match) return monthKey;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const monthName = MONTH_NAMES[monthIdx] ?? match[2];
  return `${monthName} ${year}`;
}

function calcRate(exits: number, headcount: number): number {
  if (headcount <= 0) return 0;
  return Number(((exits / headcount) * 100).toFixed(2));
}

function calcAverage(values: Array<number | null>): number | null {
  let sum = 0;
  let count = 0;
  for (const v of values) {
    if (v !== null && Number.isFinite(v)) {
      sum += v;
      count++;
    }
  }
  if (count === 0) return null;
  return Number((sum / count).toFixed(2));
}

function groupAttrition(
  records: EmployeeRecord[],
  keyExtractor: (r: EmployeeRecord) => string
): GroupAttritionMetric[] {
  const map = new Map<string, { headcount: number; exits: number }>();

  for (const r of records) {
    const key = keyExtractor(r) || 'Unspecified';
    const current = map.get(key) || { headcount: 0, exits: 0 };
    current.headcount += 1;
    if (r.Attrition === 'Yes') {
      current.exits += 1;
    }
    map.set(key, current);
  }

  return Array.from(map.entries()).map(([label, stats]) => ({
    label,
    headcount: stats.headcount,
    exits: stats.exits,
    active: stats.headcount - stats.exits,
    attritionRate: calcRate(stats.exits, stats.headcount),
  }));
}

export function filterRecords(records: EmployeeRecord[], filters: FilterState): EmployeeRecord[] {
  return records.filter((r) => {
    if (filters.department !== 'All' && r.Department !== filters.department) return false;
    if (filters.jobLevel !== 'All' && r.Job_Level !== filters.jobLevel) return false;
    if (filters.location !== 'All' && r.Location !== filters.location) return false;
    return true;
  });
}

export function getFilterOptions(records: EmployeeRecord[]) {
  const departments = new Set<string>();
  const jobLevels = new Set<string>();
  const locations = new Set<string>();

  for (const r of records) {
    if (r.Department) departments.add(r.Department);
    if (r.Job_Level) jobLevels.add(r.Job_Level);
    if (r.Location) locations.add(r.Location);
  }

  return {
    departments: Array.from(departments).sort((a, b) => a.localeCompare(b)),
    jobLevels: Array.from(jobLevels).sort((a, b) => {
      const orderA = JOB_LEVEL_ORDER[a] ?? 99;
      const orderB = JOB_LEVEL_ORDER[b] ?? 99;
      if (orderA !== orderB) return orderA - orderB;
      return a.localeCompare(b);
    }),
    locations: Array.from(locations).sort((a, b) => a.localeCompare(b)),
  };
}

export function computeAnalytics(records: EmployeeRecord[]): AnalyticsSummary {
  const totalHeadcount = records.length;
  const exitRecords = records.filter((r) => r.Attrition === 'Yes');
  const activeRecords = records.filter((r) => r.Attrition !== 'Yes');

  const totalExits = exitRecords.length;
  const activeHeadcount = activeRecords.length;
  const attritionRate = calcRate(totalExits, totalHeadcount);

  const avgTenureExits = calcAverage(exitRecords.map((r) => r.Tenure_Years));
  const avgTenureActive = calcAverage(activeRecords.map((r) => r.Tenure_Years));

  // Exit_Type counts among exits
  let voluntaryExits = 0;
  let involuntaryExits = 0;
  let unspecifiedExitType = 0;

  for (const r of exitRecords) {
    const normalized = (r.Exit_Type || '').trim().toLowerCase();
    if (normalized === 'voluntary') {
      voluntaryExits += 1;
    } else if (normalized === 'involuntary') {
      involuntaryExits += 1;
    } else {
      unspecifiedExitType += 1;
    }
  }

  const voluntaryShareOfExits = totalExits > 0 ? Number(((voluntaryExits / totalExits) * 100).toFixed(2)) : 0;
  const involuntaryShareOfExits = totalExits > 0 ? Number(((involuntaryExits / totalExits) * 100).toFixed(2)) : 0;

  const departmentStats = groupAttrition(records, (r) => r.Department).sort(
    (a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits
  );

  const jobLevelStats = groupAttrition(records, (r) => r.Job_Level).sort((a, b) => {
    const orderA = JOB_LEVEL_ORDER[a.label] ?? 99;
    const orderB = JOB_LEVEL_ORDER[b.label] ?? 99;
    if (orderA !== orderB) return orderA - orderB;
    return a.label.localeCompare(b.label);
  });

  const locationStats = groupAttrition(records, (r) => r.Location).sort(
    (a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits
  );

  // Monthly exits from Exit_Date
  const monthMap = new Map<
    string,
    { total: number; voluntary: number; involuntary: number }
  >();
  let undatedExitsCount = 0;

  for (const r of exitRecords) {
    const dateStr = (r.Exit_Date || '').trim();
    const match = dateStr.match(/^(\d{4}-\d{2})/);
    if (!match) {
      undatedExitsCount += 1;
      continue;
    }
    const monthKey = match[1];
    const entry = monthMap.get(monthKey) || { total: 0, voluntary: 0, involuntary: 0 };
    entry.total += 1;
    const typeNorm = (r.Exit_Type || '').trim().toLowerCase();
    if (typeNorm === 'voluntary') entry.voluntary += 1;
    else if (typeNorm === 'involuntary') entry.involuntary += 1;
    monthMap.set(monthKey, entry);
  }

  const sortedMonthKeys = Array.from(monthMap.keys()).sort();
  const monthlyExits: MonthlyExitMetric[] = sortedMonthKeys.map((monthKey) => {
    const entry = monthMap.get(monthKey)!;
    return {
      monthKey,
      label: formatMonthLabel(monthKey),
      totalExits: entry.total,
      voluntaryExits: entry.voluntary,
      involuntaryExits: entry.involuntary,
    };
  });

  const dateRangeLabel =
    monthlyExits.length > 0
      ? monthlyExits.length === 1
        ? monthlyExits[0].label
        : `${monthlyExits[0].label} – ${monthlyExits[monthlyExits.length - 1].label}`
      : 'No dated exits in selection';

  // Exit reasons among exits
  const reasonCounts = new Map<string, number>();
  for (const r of exitRecords) {
    const reason = (r.Exit_Reason || '').trim() || 'Not specified';
    reasonCounts.set(reason, (reasonCounts.get(reason) || 0) + 1);
  }

  const exitReasonStats: ExitReasonMetric[] = Array.from(reasonCounts.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      shareOfExits: totalExits > 0 ? Number(((count / totalExits) * 100).toFixed(2)) : 0,
    }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason));

  // Overtime comparison
  const otYes = records.filter((r) => r.Overtime === 'Yes');
  const otNo = records.filter((r) => r.Overtime === 'No');
  const otYesExits = otYes.filter((r) => r.Attrition === 'Yes').length;
  const otNoExits = otNo.filter((r) => r.Attrition === 'Yes').length;

  // Satisfaction, Work-Life Balance, Manager Rating segmented rates (1-2 vs 3-5)
  const scoreRate = (field: 'Job_Satisfaction' | 'Work_Life_Balance' | 'Manager_Rating', low: boolean) => {
    const subset = records.filter((r) => {
      const val = r[field];
      if (val === null) return false;
      return low ? val <= 2 : val >= 3;
    });
    if (subset.length === 0) return null;
    const exits = subset.filter((r) => r.Attrition === 'Yes').length;
    return calcRate(exits, subset.length);
  };

  // Tenure bands
  const tenureOrder = ['< 1 yr', '1–3 yrs', '3–5 yrs', '5+ yrs'];
  const tenureMap = new Map<string, { headcount: number; exits: number }>();
  tenureOrder.forEach((b) => tenureMap.set(b, { headcount: 0, exits: 0 }));

  for (const r of records) {
    if (r.Tenure_Years === null) continue;
    const t = r.Tenure_Years;
    const band = t < 1 ? '< 1 yr' : t < 3 ? '1–3 yrs' : t < 5 ? '3–5 yrs' : '5+ yrs';
    const cur = tenureMap.get(band)!;
    cur.headcount += 1;
    if (r.Attrition === 'Yes') cur.exits += 1;
  }

  const tenureBands: GroupAttritionMetric[] = tenureOrder
    .map((label) => {
      const s = tenureMap.get(label)!;
      return {
        label,
        headcount: s.headcount,
        exits: s.exits,
        active: s.headcount - s.exits,
        attritionRate: calcRate(s.exits, s.headcount),
      };
    })
    .filter((b) => b.headcount > 0);

  // Promotion gap bands
  const promoOrder = ['< 1 yr', '1–3 yrs', '3+ yrs'];
  const promoMap = new Map<string, { headcount: number; exits: number }>();
  promoOrder.forEach((b) => promoMap.set(b, { headcount: 0, exits: 0 }));

  for (const r of records) {
    if (r.Years_Since_Promotion === null) continue;
    const p = r.Years_Since_Promotion;
    const band = p < 1 ? '< 1 yr' : p < 3 ? '1–3 yrs' : '3+ yrs';
    const cur = promoMap.get(band)!;
    cur.headcount += 1;
    if (r.Attrition === 'Yes') cur.exits += 1;
  }

  const promoGapBands: GroupAttritionMetric[] = promoOrder
    .map((label) => {
      const s = promoMap.get(label)!;
      return {
        label,
        headcount: s.headcount,
        exits: s.exits,
        active: s.headcount - s.exits,
        attritionRate: calcRate(s.exits, s.headcount),
      };
    })
    .filter((b) => b.headcount > 0);

  // Strong performers (Performance_Rating 4 or 5)
  const strongPerformers = records.filter(
    (r) => r.Performance_Rating !== null && r.Performance_Rating >= 4
  );
  const strongPerformersExits = strongPerformers.filter((r) => r.Attrition === 'Yes').length;

  return {
    totalHeadcount,
    totalExits,
    activeHeadcount,
    attritionRate,
    avgTenureExits,
    avgTenureActive,

    voluntaryExits,
    involuntaryExits,
    unspecifiedExitType,
    voluntaryShareOfExits,
    involuntaryShareOfExits,

    departmentStats,
    jobLevelStats,
    locationStats,
    monthlyExits,
    undatedExitsCount,
    exitReasonStats,
    dateRangeLabel,

    factors: {
      overtimeYesRate: calcRate(otYesExits, otYes.length),
      overtimeYesCount: otYes.length,
      overtimeYesExits: otYesExits,
      overtimeNoRate: calcRate(otNoExits, otNo.length),
      overtimeNoCount: otNo.length,
      overtimeNoExits: otNoExits,

      avgJobSatisfactionExits: calcAverage(exitRecords.map((r) => r.Job_Satisfaction)),
      avgJobSatisfactionActive: calcAverage(activeRecords.map((r) => r.Job_Satisfaction)),
      lowSatisfactionRate: scoreRate('Job_Satisfaction', true),
      highSatisfactionRate: scoreRate('Job_Satisfaction', false),

      avgWorkLifeExits: calcAverage(exitRecords.map((r) => r.Work_Life_Balance)),
      avgWorkLifeActive: calcAverage(activeRecords.map((r) => r.Work_Life_Balance)),
      lowWorkLifeRate: scoreRate('Work_Life_Balance', true),
      highWorkLifeRate: scoreRate('Work_Life_Balance', false),

      avgManagerRatingExits: calcAverage(exitRecords.map((r) => r.Manager_Rating)),
      avgManagerRatingActive: calcAverage(activeRecords.map((r) => r.Manager_Rating)),
      lowManagerRatingRate: scoreRate('Manager_Rating', true),
      highManagerRatingRate: scoreRate('Manager_Rating', false),

      avgCtcExits: calcAverage(exitRecords.map((r) => r.Annual_CTC_Lakh)),
      avgCtcActive: calcAverage(activeRecords.map((r) => r.Annual_CTC_Lakh)),

      avgTenureExits,
      avgTenureActive,
      tenureBands,

      avgPromoGapExits: calcAverage(exitRecords.map((r) => r.Years_Since_Promotion)),
      avgPromoGapActive: calcAverage(activeRecords.map((r) => r.Years_Since_Promotion)),
      promoGapBands,

      strongPerformersTotal: strongPerformers.length,
      strongPerformersExits,
      strongPerformersRate: calcRate(strongPerformersExits, strongPerformers.length),
      strongPerformersShareOfExits: calcRate(strongPerformersExits, totalExits),
    },
  };
}

function fmtNum(val: number | null, suffix = ''): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  return `${val.toFixed(2)}${suffix}`;
}

export function generateBusinessStory(
  summary: AnalyticsSummary,
  filters: FilterState
): BusinessStory {
  const scopeParts: string[] = [];
  if (filters.department !== 'All') scopeParts.push(`Department: ${filters.department}`);
  if (filters.jobLevel !== 'All') scopeParts.push(`Job Level: ${filters.jobLevel}`);
  if (filters.location !== 'All') scopeParts.push(`Location: ${filters.location}`);
  const scopeLabel = scopeParts.length > 0 ? scopeParts.join(' · ') : 'All Departments, Job Levels & Locations';

  if (summary.totalHeadcount === 0) {
    return {
      contextHeadline: `No records match the current filter (${scopeLabel}).`,
      contextBody: 'Adjust or clear one or more filters to inspect attrition patterns and retention recommendations.',
      questions: [],
      firstStepSummary: 'Clear active filters to restore workforce records.',
      recommendedActions: [],
      methodologyNote:
        'Attrition rate is computed as (Exits / Selected Headcount) × 100. Observed patterns indicate statistical association rather than proven causation.',
    };
  }

  const topDept = summary.departmentStats[0];
  const topJobLevel = [...summary.jobLevelStats].sort(
    (a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits
  )[0];
  const topLocation = summary.locationStats[0];
  const topReasons = summary.exitReasonStats.slice(0, 3);
  const f = summary.factors;

  const contextHeadline =
    summary.totalExits > 0
      ? `${summary.totalExits.toLocaleString()} exits out of ${summary.totalHeadcount.toLocaleString()} employees (${summary.attritionRate.toFixed(2)}% attrition) across ${scopeLabel}.`
      : `0 exits recorded among ${summary.totalHeadcount.toLocaleString()} employees across ${scopeLabel}.`;

  const contextBody =
    summary.totalExits > 0
      ? `During ${summary.dateRangeLabel}, ${summary.voluntaryExits.toLocaleString()} exits (${summary.voluntaryShareOfExits.toFixed(2)}%) were voluntary and ${summary.involuntaryExits.toLocaleString()} (${summary.involuntaryShareOfExits.toFixed(2)}%) were involuntary${summary.unspecifiedExitType > 0 ? `, with ${summary.unspecifiedExitType} unspecified` : ''}. Employees who left averaged ${fmtNum(summary.avgTenureExits, ' years')} of tenure compared to ${fmtNum(summary.avgTenureActive, ' years')} among retained staff.`
      : `No attrition events were recorded in the selected workforce segment (${summary.totalHeadcount.toLocaleString()} active employees).`;

  const otDiff = Number((f.overtimeYesRate - f.overtimeNoRate).toFixed(2));
  const highestTenureBand = [...f.tenureBands].sort((a, b) => b.attritionRate - a.attritionRate)[0];
  const highestPromoBand = [...f.promoGapBands].sort((a, b) => b.attritionRate - a.attritionRate)[0];

  const questions: StoryQuestionAnswer[] = [
    {
      id: 'q1',
      question: '1. What is the overall attrition rate?',
      headlineMetric: `${summary.attritionRate.toFixed(2)}%`,
      answer: `Out of ${summary.totalHeadcount.toLocaleString()} selected employees, ${summary.totalExits.toLocaleString()} exited (Attrition = Yes) and ${summary.activeHeadcount.toLocaleString()} remained active, producing an attrition rate of ${summary.attritionRate.toFixed(2)}%.`,
    },
    {
      id: 'q2',
      question: '2. What percentage of exits are voluntary?',
      headlineMetric: summary.totalExits > 0 ? `${summary.voluntaryShareOfExits.toFixed(2)}%` : '0.00%',
      answer:
        summary.totalExits > 0
          ? `Of the ${summary.totalExits.toLocaleString()} exits recorded in Exit_Type, ${summary.voluntaryExits.toLocaleString()} (${summary.voluntaryShareOfExits.toFixed(2)}%) were voluntary and ${summary.involuntaryExits.toLocaleString()} (${summary.involuntaryShareOfExits.toFixed(2)}%) were involuntary${summary.unspecifiedExitType > 0 ? ` (${summary.unspecifiedExitType} unspecified)` : ''}.`
          : 'There are 0 exits in the current selection, so voluntary exit share is 0.00%.',
    },
    {
      id: 'q3',
      question: '3. Which departments, job levels and locations have the highest attrition rates?',
      headlineMetric: topDept ? `${topDept.label} (${topDept.attritionRate.toFixed(2)}%)` : '—',
      answer: [
        topDept
          ? `Department: ${topDept.label} leads at ${topDept.attritionRate.toFixed(2)}% (${topDept.exits} exits / ${topDept.headcount} headcount)${summary.departmentStats.length > 1 ? `, followed by ${summary.departmentStats[1].label} at ${summary.departmentStats[1].attritionRate.toFixed(2)}% (${summary.departmentStats[1].exits}/${summary.departmentStats[1].headcount})` : ''}.`
          : '',
        topJobLevel
          ? `Job Level: ${topJobLevel.label} has the highest rate at ${topJobLevel.attritionRate.toFixed(2)}% (${topJobLevel.exits}/${topJobLevel.headcount}).`
          : '',
        topLocation
          ? `Location: ${topLocation.label} records the highest rate at ${topLocation.attritionRate.toFixed(2)}% (${topLocation.exits}/${topLocation.headcount}).`
          : '',
      ]
        .filter(Boolean)
        .join(' '),
    },
    {
      id: 'q4',
      question:
        '4. How are overtime, satisfaction, work-life balance, manager rating, pay, tenure and promotion gap associated with attrition?',
      headlineMetric:
        f.overtimeYesCount > 0 && f.overtimeNoCount > 0
          ? `${otDiff >= 0 ? '+' : ''}${otDiff.toFixed(2)} pp Overtime Gap`
          : `${summary.attritionRate.toFixed(2)}% Selection Rate`,
      answer: [
        `Overtime: Employees working overtime show ${f.overtimeYesRate.toFixed(2)}% attrition (${f.overtimeYesExits}/${f.overtimeYesCount}) versus ${f.overtimeNoRate.toFixed(2)}% without overtime (${f.overtimeNoExits}/${f.overtimeNoCount}).`,
        `Satisfaction & Work-Life Balance: Low job satisfaction (1–2) is associated with ${f.lowSatisfactionRate !== null ? `${f.lowSatisfactionRate.toFixed(2)}%` : 'N/A'} attrition vs ${f.highSatisfactionRate !== null ? `${f.highSatisfactionRate.toFixed(2)}%` : 'N/A'} for scores 3–5 (exits avg ${fmtNum(f.avgJobSatisfactionExits)} vs active ${fmtNum(f.avgJobSatisfactionActive)}); low work-life balance (1–2) shows ${f.lowWorkLifeRate !== null ? `${f.lowWorkLifeRate.toFixed(2)}%` : 'N/A'} vs ${f.highWorkLifeRate !== null ? `${f.highWorkLifeRate.toFixed(2)}%` : 'N/A'} (avg ${fmtNum(f.avgWorkLifeExits)} vs ${fmtNum(f.avgWorkLifeActive)}).`,
        `Manager Rating & Pay: Low manager ratings (1–2) coincide with ${f.lowManagerRatingRate !== null ? `${f.lowManagerRatingRate.toFixed(2)}%` : 'N/A'} attrition vs ${f.highManagerRatingRate !== null ? `${f.highManagerRatingRate.toFixed(2)}%` : 'N/A'} for ratings 3–5 (avg ${fmtNum(f.avgManagerRatingExits)} vs ${fmtNum(f.avgManagerRatingActive)}). Exiting staff averaged ₹${fmtNum(f.avgCtcExits, 'L')} CTC compared to ₹${fmtNum(f.avgCtcActive, 'L')} for active staff.`,
        `Tenure & Promotion Gap: Exits averaged ${fmtNum(f.avgTenureExits, ' yrs')} tenure (active: ${fmtNum(f.avgTenureActive, ' yrs')})${highestTenureBand ? `, with highest attrition in the ${highestTenureBand.label} band (${highestTenureBand.attritionRate.toFixed(2)}%)` : ''}; years since promotion averaged ${fmtNum(f.avgPromoGapExits, ' yrs')} for exits vs ${fmtNum(f.avgPromoGapActive, ' yrs')} for active staff${highestPromoBand ? ` (highest band: ${highestPromoBand.label} at ${highestPromoBand.attritionRate.toFixed(2)}%)` : ''}. These patterns reflect observed associations, not proven causation.`,
      ].join(' '),
    },
    {
      id: 'q5',
      question: '5. Are strong performers with ratings 4 or 5 leaving?',
      headlineMetric:
        f.strongPerformersTotal > 0
          ? `${f.strongPerformersExits.toLocaleString()} Exits (${f.strongPerformersRate.toFixed(2)}%)`
          : '0 Strong Performers',
      answer:
        f.strongPerformersTotal > 0
          ? `Yes. Out of ${f.strongPerformersTotal.toLocaleString()} employees rated 4 or 5, ${f.strongPerformersExits.toLocaleString()} exited—an attrition rate of ${f.strongPerformersRate.toFixed(2)}% (${f.strongPerformersRate >= summary.attritionRate ? 'above' : 'below'} the ${summary.attritionRate.toFixed(2)}% selection rate). Strong performers account for ${f.strongPerformersShareOfExits.toFixed(2)}% of all exits in this view.`
          : 'There are no employees with performance ratings of 4 or 5 in the current filter selection.',
    },
  ];

  // Dynamic Q6 & 3 practical HR actions grounded in the filtered metrics
  const topReasonText =
    topReasons.length > 0
      ? topReasons.map((r) => `${r.reason} (${r.count})`).join(', ')
      : 'no recorded exit reasons';

  const firstStepSummary =
    summary.totalExits === 0
      ? `Maintain current retention practices across ${scopeLabel}, as 0 exits were observed in this selection.`
      : `Prioritise immediate retention reviews in ${topDept ? topDept.label : 'high-attrition teams'} (${topDept ? `${topDept.attritionRate.toFixed(2)}%` : ''}) and ${topJobLevel ? topJobLevel.label : 'frontline roles'}, focusing on employees logging overtime (${f.overtimeYesRate.toFixed(2)}% attrition) and addressing the leading voluntary exit drivers: ${topReasonText}.`;

  questions.push({
    id: 'q6',
    question: '6. What should HR do first?',
    headlineMetric: topDept ? `Focus: ${topDept.label} & Overtime` : 'Targeted Retention',
    answer: firstStepSummary,
  });

  const recommendedActions: RecommendedAction[] = [];

  if (summary.totalExits > 0) {
    // Action 1: Overtime & Workload Rebalancing in highest-risk groups
    recommendedActions.push({
      priority: 'Action 01',
      title: `Rebalance Overtime & Early-Tenure Support in ${topDept ? topDept.label : 'High-Attrition Teams'}`,
      rationale: `Employees with Overtime = Yes exited at ${f.overtimeYesRate.toFixed(2)}% (${f.overtimeYesExits}/${f.overtimeYesCount}) versus ${f.overtimeNoRate.toFixed(2)}% without overtime, while ${topDept ? `${topDept.label} (${topDept.attritionRate.toFixed(2)}%)` : 'key teams'} and ${topJobLevel ? `${topJobLevel.label} (${topJobLevel.attritionRate.toFixed(2)}%)` : 'entry/mid roles'} experience the steepest turnover${highestTenureBand ? `, led by the ${highestTenureBand.label} tenure band (${highestTenureBand.attritionRate.toFixed(2)}%)` : ''}.`,
      actionSteps:
        'Audit shift/workload allocation in high-overtime teams, set overtime thresholds with compensatory time off, and introduce structured 90-day and 12-month check-ins for newer hires.',
      evidenceMetric: `Overtime attrition: ${f.overtimeYesRate.toFixed(2)}% vs ${f.overtimeNoRate.toFixed(2)}%`,
    });

    // Action 2: Manager Effectiveness & Stay Interviews
    recommendedActions.push({
      priority: 'Action 02',
      title: 'Target Manager Enablement & Structured Stay Conversations',
      rationale: `Low manager ratings (1–2) are associated with ${f.lowManagerRatingRate !== null ? `${f.lowManagerRatingRate.toFixed(2)}%` : 'elevated'} attrition versus ${f.highManagerRatingRate !== null ? `${f.highManagerRatingRate.toFixed(2)}%` : 'lower rates'} for ratings 3–5, and Manager relationship plus Work-life balance together drive substantial voluntary exits.`,
      actionSteps:
        'Provide people-management coaching for leaders with ratings of 1–2, launch quarterly skip-level stay interviews in highest-exit locations, and standardize flexible hybrid/workload guidelines.',
      evidenceMetric: `Low manager rating attrition: ${f.lowManagerRatingRate !== null ? `${f.lowManagerRatingRate.toFixed(2)}%` : 'N/A'}`,
    });

    // Action 3: Compensation Benchmarking & Strong-Performer Career Pathing
    recommendedActions.push({
      priority: 'Action 03',
      title: 'Retain Strong Performers (Ratings 4–5) via Pay & Progression Reviews',
      rationale: `${f.strongPerformersExits.toLocaleString()} strong performers (ratings 4–5) exited (${f.strongPerformersRate.toFixed(2)}% rate; ${f.strongPerformersShareOfExits.toFixed(2)}% of total exits). Average CTC among leavers was ₹${fmtNum(f.avgCtcExits, 'L')} vs ₹${fmtNum(f.avgCtcActive, 'L')} among active employees, with Better pay and Career growth ranking among top exit drivers.`,
      actionSteps:
        'Conduct a targeted compensation-band audit for high performers in L1–L2 roles and publish transparent promotion criteria and internal mobility tracks for employees past 2+ years in role.',
      evidenceMetric: `Strong performer exits: ${f.strongPerformersExits} (${f.strongPerformersRate.toFixed(2)}%)`,
    });
  } else {
    recommendedActions.push({
      priority: 'Action 01',
      title: 'Sustain Workload & Work-Life Balance Guardrails',
      rationale: `No exits occurred in this selection (${summary.totalHeadcount} active employees).`,
      actionSteps:
        'Continue monitoring overtime hours and work-life balance survey trends quarterly to preserve stability.',
      evidenceMetric: `0 exits / ${summary.totalHeadcount} headcount`,
    });
    recommendedActions.push({
      priority: 'Action 02',
      title: 'Maintain Regular Manager Check-Ins & Recognition',
      rationale: 'Active engagement prevents sudden voluntary departures among top contributors.',
      actionSteps:
        'Keep quarterly career progression conversations active, especially for employees rated 4 or 5.',
      evidenceMetric: `${f.strongPerformersTotal} strong performers retained`,
    });
    recommendedActions.push({
      priority: 'Action 03',
      title: 'Benchmark Pay & Promotion Readiness Annually',
      rationale: 'Proactive market alignment reduces future compensation-driven turnover risk.',
      actionSteps:
        'Review Annual CTC competitiveness and promotion readiness ahead of annual appraisal cycles.',
      evidenceMetric: `Avg active CTC: ₹${fmtNum(f.avgCtcActive, 'L')}`,
    });
  }

  return {
    contextHeadline,
    contextBody,
    questions,
    firstStepSummary,
    recommendedActions,
    methodologyNote:
      'Methodology & Ethics Guardrail: Attrition rate = (Exits ÷ Selected Headcount) × 100, where Exits are records with Attrition = Yes and voluntary share is derived from Exit_Type. All figures reflect observed statistical associations in the loaded dataset and do not imply causation. Employee IDs are excluded from visualisations, and retention actions never evaluate employees using age or gender.',
  };
}
