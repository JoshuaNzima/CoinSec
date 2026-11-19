import React from 'react';
import IconMapper from '@/Components/IconMapper';
import LeadCard from './LeadCard';
import { LEAD_STAGES, STAGE_META } from './stageMeta';
import type { LeadRow } from './types';

/**
 * The kanban view of the funnel: one column per stage, in pipeline order.
 *
 * Columns are a fixed 280px track inside a horizontal scroller rather than a
 * responsive grid, because five funnel columns squashed into a three-quarter
 * shell width (the Tasks panel open) would clip every card. A scroller keeps
 * each column legible at any shell width, and on a phone it scrolls sideways
 * instead of overflowing the viewport.
 */
interface PipelineBoardProps {
  leads: LeadRow[];
  /** True when the backend capped the funnel and some leads are not shown. */
  truncated: boolean;
  /** The lead whose stage change is in flight, if any. */
  movingLeadId: number | null;
  onStageChange: (lead: LeadRow, status: string) => void;
  onEdit: (lead: LeadRow) => void;
  onConvert: (lead: LeadRow) => void;
  onDelete: (lead: LeadRow) => void;
}

export function PipelineBoard({
  leads,
  truncated,
  movingLeadId,
  onStageChange,
  onEdit,
  onConvert,
  onDelete,
}: PipelineBoardProps) {
  return (
    <div className="space-y-3">
      {truncated ? (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-900/20 dark:text-amber-200">
          <IconMapper name="TriangleAlert" size={16} className="mt-0.5 shrink-0" />
          <span>
            The board shows the 200 highest-scoring leads only. Use the filters or the table view to reach the rest.
          </span>
        </div>
      ) : null}

      <div className="flex gap-4 overflow-x-auto pb-2">
        {LEAD_STAGES.map((stage) => {
          const meta = STAGE_META[stage];
          const columnLeads = leads.filter((lead) => lead.status === stage);

          return (
            <section key={stage} className="w-[280px] shrink-0">
              <div className="rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900/60">
                <div className={`h-1 rounded-t-xl ${meta.rule}`} />

                <header className="flex items-start justify-between gap-2 px-3 py-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                      <IconMapper name={meta.icon} size={16} className="text-coin-500" />
                      <span className="truncate">{meta.label}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-tight text-gray-500 dark:text-gray-400">{meta.hint}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-gray-700 shadow-sm shadow-black/5 dark:bg-gray-950 dark:text-gray-200 dark:shadow-none">
                    {columnLeads.length}
                  </span>
                </header>

                <div className="max-h-[70vh] space-y-2 overflow-y-auto px-2 pb-2">
                  {columnLeads.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-gray-300 px-3 py-6 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
                      No leads in this stage
                    </p>
                  ) : (
                    columnLeads.map((lead) => (
                      <LeadCard
                        key={lead.id}
                        lead={lead}
                        movingStage={movingLeadId === lead.id}
                        onStageChange={onStageChange}
                        onEdit={onEdit}
                        onConvert={onConvert}
                        onDelete={onDelete}
                      />
                    ))
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export default PipelineBoard;
