import React from 'react';
import { Download } from 'lucide-react';
import { BusinessStory } from '../types/hr';

interface StoryDeskProps {
  story: BusinessStory;
  onDownloadStory: () => void;
  disabled: boolean;
}

export const StoryDesk: React.FC<StoryDeskProps> = ({
  story,
  onDownloadStory,
  disabled,
}) => {
  return (
    <section
      id="story"
      aria-label="HR Business Storytelling Desk"
      className="rounded-xl border border-slate-200 bg-white overflow-hidden"
    >
      {/* Header Band in Navy */}
      <div className="bg-[#0F2544] px-6 py-6 text-white sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-teal-300">
              Executive Retention Brief · Context, Insight & Recommended Action
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-white [text-wrap:balance]">
              HR Attrition Story Desk
            </h2>
          </div>
          <button
            type="button"
            onClick={onDownloadStory}
            disabled={disabled}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download Story (.txt)</span>
          </button>
        </div>
      </div>

      <div className="space-y-8 p-6 sm:p-8">
        {/* 1. Context */}
        <div className="space-y-2 border-b border-slate-200 pb-6">
          <h3 className="text-sm font-semibold text-teal-700">01. Context</h3>
          <p className="text-lg font-semibold text-slate-900 [text-wrap:balance]">
            {story.contextHeadline}
          </p>
          <p className="max-w-4xl text-sm leading-relaxed text-slate-600">
            {story.contextBody}
          </p>
        </div>

        {/* 2. Insight (6 Business Questions) */}
        {story.questions.length > 0 && (
          <div className="space-y-4 border-b border-slate-200 pb-8">
            <div>
              <h3 className="text-sm font-semibold text-teal-700">
                02. Analytical Insights
              </h3>
              <p className="text-sm text-slate-600">
                Direct answers computed live from the currently filtered workforce dataset.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {story.questions.map((item) => (
                <article
                  key={item.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/60 p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className="text-sm font-semibold text-slate-900">
                        {item.question}
                      </h4>
                      <span className="font-mono-tabular text-sm font-semibold text-teal-700 whitespace-nowrap shrink-0">
                        {item.headlineMetric}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-600">
                      {item.answer}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* 3. Recommended Actions */}
        {story.recommendedActions.length > 0 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-teal-700">
                03. Recommended HR Actions
              </h3>
              <p className="text-sm text-slate-600">
                Three practical retention priorities grounded directly in the observed dataset metrics.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {story.recommendedActions.map((action) => (
                <article
                  key={action.priority}
                  className="rounded-lg border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-teal-700">
                        {action.priority}
                      </span>
                      <span className="font-mono-tabular text-slate-500 truncate">
                        {action.evidenceMetric}
                      </span>
                    </div>
                    <h4 className="text-base font-semibold text-slate-900 [text-wrap:balance]">
                      {action.title}
                    </h4>
                    <p className="text-xs leading-relaxed text-slate-600">
                      <span className="font-semibold text-slate-800">Dataset Evidence: </span>
                      {action.rationale}
                    </p>
                  </div>
                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-xs leading-relaxed text-slate-700">
                      <span className="font-semibold text-[#0F2544]">Recommended Step: </span>
                      {action.actionSteps}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Methodology & Ethics Note */}
        <p className="border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
          {story.methodologyNote}
        </p>
      </div>
    </section>
  );
};
