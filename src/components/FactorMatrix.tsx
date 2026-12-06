import React from 'react';
import { AnalyticsSummary } from '../types/hr';

interface FactorMatrixProps {
  summary: AnalyticsSummary;
}

function fmt(val: number | null, suffix = ''): string {
  if (val === null || !Number.isFinite(val)) return '—';
  return `${val.toFixed(2)}${suffix}`;
}

export const FactorMatrix: React.FC<FactorMatrixProps> = ({ summary }) => {
  const { factors } = summary;

  const comparisonRows = [
    {
      factor: 'Job Satisfaction (1–5)',
      exitsAvg: fmt(factors.avgJobSatisfactionExits),
      activeAvg: fmt(factors.avgJobSatisfactionActive),
      patternNote:
        factors.lowSatisfactionRate !== null && factors.highSatisfactionRate !== null
          ? `Score 1–2: ${factors.lowSatisfactionRate.toFixed(2)}% vs Score 3–5: ${factors.highSatisfactionRate.toFixed(2)}%`
          : 'Insufficient records',
    },
    {
      factor: 'Work-Life Balance (1–5)',
      exitsAvg: fmt(factors.avgWorkLifeExits),
      activeAvg: fmt(factors.avgWorkLifeActive),
      patternNote:
        factors.lowWorkLifeRate !== null && factors.highWorkLifeRate !== null
          ? `Score 1–2: ${factors.lowWorkLifeRate.toFixed(2)}% vs Score 3–5: ${factors.highWorkLifeRate.toFixed(2)}%`
          : 'Insufficient records',
    },
    {
      factor: 'Manager Rating (1–5)',
      exitsAvg: fmt(factors.avgManagerRatingExits),
      activeAvg: fmt(factors.avgManagerRatingActive),
      patternNote:
        factors.lowManagerRatingRate !== null && factors.highManagerRatingRate !== null
          ? `Rating 1–2: ${factors.lowManagerRatingRate.toFixed(2)}% vs Rating 3–5: ${factors.highManagerRatingRate.toFixed(2)}%`
          : 'Insufficient records',
    },
    {
      factor: 'Annual CTC (₹ Lakh)',
      exitsAvg: factors.avgCtcExits !== null ? `₹${fmt(factors.avgCtcExits, 'L')}` : '—',
      activeAvg: factors.avgCtcActive !== null ? `₹${fmt(factors.avgCtcActive, 'L')}` : '—',
      patternNote:
        factors.avgCtcExits !== null && factors.avgCtcActive !== null
          ? `Gap: ₹${(factors.avgCtcActive - factors.avgCtcExits).toFixed(2)}L lower among exits`
          : 'Insufficient records',
    },
    {
      factor: 'Tenure (Years)',
      exitsAvg: fmt(factors.avgTenureExits, ' yrs'),
      activeAvg: fmt(factors.avgTenureActive, ' yrs'),
      patternNote:
        factors.tenureBands.length > 0
          ? factors.tenureBands.map((b) => `${b.label}: ${b.attritionRate.toFixed(1)}%`).join(' · ')
          : 'Insufficient records',
    },
    {
      factor: 'Years Since Promotion',
      exitsAvg: fmt(factors.avgPromoGapExits, ' yrs'),
      activeAvg: fmt(factors.avgPromoGapActive, ' yrs'),
      patternNote:
        factors.promoGapBands.length > 0
          ? factors.promoGapBands.map((b) => `${b.label}: ${b.attritionRate.toFixed(1)}%`).join(' · ')
          : 'Insufficient records',
    },
  ];

  return (
    <section id="factors" aria-label="Workforce Factor & Location Breakdown" className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          Workforce Factor & Location Breakdown
        </h2>
        <p className="text-sm text-slate-600">
          Direct comparison of workplace experience, pay, tenure, promotion cadence, strong performers, and office locations.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Factor Association Table (2 cols on lg) */}
        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-2 overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Exited vs. Active Factor Benchmarks
              </h3>
              <p className="text-xs text-slate-500">
                Observed statistical averages and segmented attrition rates (non-causal)
              </p>
            </div>
            <div className="text-xs text-slate-600 tabular-nums">
              Strong Performers (4–5): <span className="font-semibold text-slate-900">{factors.strongPerformersExits}</span> / {factors.strongPerformersTotal} exited ({factors.strongPerformersRate.toFixed(2)}%)
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5">Workplace Factor</th>
                  <th className="py-3 px-4 text-right">Exited Avg</th>
                  <th className="py-3 px-4 text-right">Active Avg</th>
                  <th className="py-3 px-5">Observed Segment Attrition</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {comparisonRows.map((row) => (
                  <tr key={row.factor} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-5 font-medium text-slate-900 whitespace-nowrap">
                      {row.factor}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-teal-700 font-medium whitespace-nowrap">
                      {row.exitsAvg}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-slate-700 whitespace-nowrap">
                      {row.activeAvg}
                    </td>
                    <td className="py-3 px-5 text-xs text-slate-600 tabular-nums">
                      {row.patternNote}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Location Breakdown Table (1 col on lg) */}
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="text-base font-semibold text-slate-900">
              Location Attrition Ranking
            </h3>
            <p className="text-xs text-slate-500">
              Headcount, exits, and rate by office hub
            </p>
          </div>
          {summary.locationStats.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-5">Location</th>
                    <th className="py-3 px-3 text-right">Staff</th>
                    <th className="py-3 px-3 text-right">Exits</th>
                    <th className="py-3 px-5 text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {summary.locationStats.map((loc, idx) => (
                    <tr key={loc.label} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-5 font-medium text-slate-900 whitespace-nowrap">
                        {loc.label}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular text-slate-600">
                        {loc.headcount}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular text-slate-700">
                        {loc.exits}
                      </td>
                      <td
                        className={`py-3 px-5 text-right font-mono-tabular font-semibold ${
                          idx === 0 && loc.attritionRate > 0 ? 'text-teal-700' : 'text-slate-900'
                        }`}
                      >
                        {loc.attritionRate.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6 text-sm text-slate-500">No location records in selection.</div>
          )}
        </div>
      </div>
    </section>
  );
};
