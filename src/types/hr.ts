export const REQUIRED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
] as const;

export type RequiredColumn = (typeof REQUIRED_COLUMNS)[number];

export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number | null;
  Tenure_Years: number | null;
  Annual_CTC_Lakh: number | null;
  Work_Mode: string;
  Commute_Minutes: number | null;
  Overtime: 'Yes' | 'No' | string;
  Job_Satisfaction: number | null;
  Work_Life_Balance: number | null;
  Manager_Rating: number | null;
  Performance_Rating: number | null;
  Years_Since_Promotion: number | null;
  Training_Hours: number | null;
  Attrition: 'Yes' | 'No';
  Exit_Date: string;
  Exit_Type: string;
  Exit_Reason: string;
  [key: string]: string | number | null;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
}

export interface GroupAttritionMetric {
  label: string;
  headcount: number;
  exits: number;
  active: number;
  attritionRate: number;
}

export interface MonthlyExitMetric {
  monthKey: string; // YYYY-MM
  label: string; // e.g. Apr 2025
  totalExits: number;
  voluntaryExits: number;
  involuntaryExits: number;
}

export interface ExitReasonMetric {
  reason: string;
  count: number;
  shareOfExits: number;
}

export interface FactorComparison {
  overtimeYesRate: number;
  overtimeYesCount: number;
  overtimeYesExits: number;
  overtimeNoRate: number;
  overtimeNoCount: number;
  overtimeNoExits: number;

  avgJobSatisfactionExits: number | null;
  avgJobSatisfactionActive: number | null;
  lowSatisfactionRate: number | null;
  highSatisfactionRate: number | null;

  avgWorkLifeExits: number | null;
  avgWorkLifeActive: number | null;
  lowWorkLifeRate: number | null;
  highWorkLifeRate: number | null;

  avgManagerRatingExits: number | null;
  avgManagerRatingActive: number | null;
  lowManagerRatingRate: number | null;
  highManagerRatingRate: number | null;

  avgCtcExits: number | null;
  avgCtcActive: number | null;

  avgTenureExits: number | null;
  avgTenureActive: number | null;
  tenureBands: GroupAttritionMetric[];

  avgPromoGapExits: number | null;
  avgPromoGapActive: number | null;
  promoGapBands: GroupAttritionMetric[];

  strongPerformersTotal: number;
  strongPerformersExits: number;
  strongPerformersRate: number;
  strongPerformersShareOfExits: number;
}

export interface AnalyticsSummary {
  totalHeadcount: number;
  totalExits: number;
  activeHeadcount: number;
  attritionRate: number;
  avgTenureExits: number | null;
  avgTenureActive: number | null;

  voluntaryExits: number;
  involuntaryExits: number;
  unspecifiedExitType: number;
  voluntaryShareOfExits: number;
  involuntaryShareOfExits: number;

  departmentStats: GroupAttritionMetric[];
  jobLevelStats: GroupAttritionMetric[];
  locationStats: GroupAttritionMetric[];
  monthlyExits: MonthlyExitMetric[];
  undatedExitsCount: number;
  exitReasonStats: ExitReasonMetric[];
  factors: FactorComparison;

  dateRangeLabel: string;
}

export interface RecommendedAction {
  priority: string;
  title: string;
  rationale: string;
  actionSteps: string;
  evidenceMetric: string;
}

export interface StoryQuestionAnswer {
  id: string;
  question: string;
  headlineMetric: string;
  answer: string;
}

export interface BusinessStory {
  contextHeadline: string;
  contextBody: string;
  questions: StoryQuestionAnswer[];
  firstStepSummary: string;
  recommendedActions: RecommendedAction[];
  methodologyNote: string;
}

export interface DatasetMetadata {
  sourceName: string;
  isDefault: boolean;
  totalRecords: number;
  columns: string[];
  loadedAt: string;
}
