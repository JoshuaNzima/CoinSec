// ===================================================================
// Incident brief field definitions (Supervisor Improvement Plan, Phase 5)
// ===================================================================
// The log / escalate / resolve actions all capture the same kind of
// narrative text on the same shared incidents table. These definitions
// are what IncidentBriefFields renders from, so the four textareas have
// one label, one placeholder and one hint wherever they appear.
// ===================================================================

import type { IncidentStage } from '@/types/incidents';

export type IncidentBriefFieldKey = 'cause' | 'action_plan' | 'escalation_brief' | 'resolution_summary';

export interface IncidentBriefFieldDefinition {
  key: IncidentBriefFieldKey;
  label: string;
  placeholder: string;
  hint: string;
  required: boolean;
  rows: number;
}

export const INCIDENT_BRIEF_FIELDS: Record<IncidentBriefFieldKey, IncidentBriefFieldDefinition> = {
  cause: {
    key: 'cause',
    label: 'Root cause',
    placeholder: 'Why did this happen? What was the underlying cause?',
    hint: 'Optional, but this is what makes the incident actionable for the Control Room.',
    required: false,
    rows: 3,
  },
  action_plan: {
    key: 'action_plan',
    label: 'Action plan',
    placeholder: 'What do you intend to do about it?',
    hint: 'Captured at log time so the intended response is on record from the start.',
    required: false,
    rows: 3,
  },
  escalation_brief: {
    key: 'escalation_brief',
    label: 'Escalation brief',
    placeholder: 'What has been done so far, and what do you need from the Control Room?',
    hint: 'Required. An escalation with no narrative cannot be acted on.',
    required: true,
    rows: 4,
  },
  resolution_summary: {
    key: 'resolution_summary',
    label: 'Resolution summary',
    placeholder: 'How was the incident resolved?',
    hint: 'Required. This is the account of how the incident was closed out.',
    required: true,
    rows: 4,
  },
};

/** The brief fields each action captures, in render order. */
export const INCIDENT_BRIEF_FIELDS_BY_ACTION: Record<'log' | 'escalate' | 'resolve', IncidentBriefFieldKey[]> = {
  log: ['cause', 'action_plan'],
  escalate: ['escalation_brief', 'cause'],
  resolve: ['resolution_summary'],
};

/** The media stage each action attaches evidence to. */
export const INCIDENT_STAGE_BY_ACTION: Record<'log' | 'escalate' | 'resolve', IncidentStage> = {
  log: 'logged',
  escalate: 'escalated',
  resolve: 'resolved',
};

/** Display order and heading for the evidence gallery. */
export const INCIDENT_STAGE_LABELS: Record<IncidentStage, string> = {
  logged: 'Evidence at log time',
  escalated: 'Evidence at escalation',
  resolved: 'Evidence at resolution',
};
