import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/Components/ui/select';
import { safeRoute } from '@/utils/route';
import { LEAD_STAGES, scoreBand, stageLabel, stageMeta } from './stageMeta';
import type { LeadRow } from './types';

/**
 * One lead in the pipeline board.
 *
 * The board is a horizontal scroller of fixed-width columns, so the card is
 * built for a 280px track: a long company name truncates rather than pushing
 * the stage control out of the card, and the action row wraps instead of
 * overflowing.
 */
interface LeadCardProps {
  lead: LeadRow;
  /** True while this card's stage change is in flight. */
  movingStage: boolean;
  onStageChange: (lead: LeadRow, status: string) => void;
  onEdit: (lead: LeadRow) => void;
  onConvert: (lead: LeadRow) => void;
  onDelete: (lead: LeadRow) => void;
}

/** `2026-09-29 10:12:00` -> `29 Sep`. Falls back to the raw value. */
function shortDate(value: string | null): string {
  if (!value) return '-';
  const parsed = new Date(value.replace(' ', 'T'));
  if (Number.isNaN(parsed.getTime())) return '-';

  return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

export function LeadCard({ lead, movingStage, onStageChange, onEdit, onConvert, onDelete }: LeadCardProps) {
  const band = scoreBand(lead.score);
  const isConverted = lead.converted_client_id !== null;
  const canConvert = !isConverted && (lead.status === 'qualified' || lead.status === 'converted');

  return (
    <article className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm shadow-black/5 transition-colors hover:border-coin-300 dark:border-gray-800 dark:bg-gray-950 dark:shadow-none dark:hover:border-coin-700">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onEdit(lead)}
          className="min-w-0 flex-1 text-left text-sm font-semibold text-gray-900 hover:text-coin-700 dark:text-gray-100 dark:hover:text-coin-300"
          title={lead.name}
        >
          <span className="block truncate">{lead.name}</span>
        </button>

        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${band.className}`}>
          {lead.score ?? 0} · {band.label}
        </span>
      </div>

      <div className="mt-1 text-xs text-gray-600 dark:text-gray-300">
        <span className="block truncate">{lead.email || lead.phone || 'No contact details'}</span>
        {lead.email && lead.phone ? (
          <span className="block truncate text-gray-500 dark:text-gray-400">{lead.phone}</span>
        ) : null}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
        {lead.source ? (
          <span className="rounded bg-coin-50 px-1.5 py-0.5 text-coin-800 dark:bg-coin-900/30 dark:text-coin-200">
            {lead.source}
          </span>
        ) : null}
        {lead.campaign ? (
          <span className="max-w-[150px] truncate rounded bg-gray-100 px-1.5 py-0.5 text-gray-700 dark:bg-gray-800 dark:text-gray-200">
            {lead.campaign}
          </span>
        ) : null}
        <span className="text-gray-500 dark:text-gray-400">{shortDate(lead.created_at)}</span>
      </div>

      {isConverted ? (
        <a
          href={safeRoute('admin.clients.index')}
          className="mt-2 flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-200 dark:hover:bg-emerald-900/40"
        >
          <IconMapper name="CircleCheckBig" size={14} />
          Client #{lead.converted_client_id}
          <IconMapper name="ArrowUpRight" size={12} className="ml-auto" />
        </a>
      ) : null}

      {/* `SelectTrigger` renders its own value line and ignores its children,
          so the stage icon sits beside the control rather than inside it. */}
      <div className="mt-3 flex items-center gap-2">
        <IconMapper name={stageMeta(lead.status).icon} size={14} className="shrink-0 text-coin-500" />
        <div className="min-w-0 flex-1">
          <label className="sr-only" htmlFor={`lead-stage-${lead.id}`}>
            Stage for {lead.name}
          </label>
          <Select value={lead.status} onValueChange={(value) => onStageChange(lead, value)}>
            <SelectTrigger id={`lead-stage-${lead.id}`} aria-busy={movingStage} />
            <SelectContent>
              {LEAD_STAGES.map((stage) => (
                <SelectItem key={stage} value={stage}>
                  {stageLabel(stage)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {movingStage ? (
          <span className="shrink-0 text-[11px] font-medium text-coin-700 dark:text-coin-300">Saving</span>
        ) : null}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        {canConvert ? (
          <button
            type="button"
            onClick={() => onConvert(lead)}
            className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:text-emerald-900 dark:text-emerald-400 dark:hover:text-emerald-300"
          >
            <IconMapper name="UserPlus" size={14} />
            Convert
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => onEdit(lead)}
          className="inline-flex items-center gap-1 font-medium text-gray-700 hover:text-gray-900 dark:text-gray-300 dark:hover:text-gray-100"
        >
          <IconMapper name="Pencil" size={14} />
          Edit
        </button>
        <button
          type="button"
          onClick={() => onDelete(lead)}
          className="inline-flex items-center gap-1 font-medium text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
        >
          <IconMapper name="Trash2" size={14} />
          Delete
        </button>
      </div>
    </article>
  );
}

export default LeadCard;
