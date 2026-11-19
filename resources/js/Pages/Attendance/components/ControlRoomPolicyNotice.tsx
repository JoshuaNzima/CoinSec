import React from 'react';
import IconMapper from '@/Components/IconMapper';
import type { LastWeekRange } from '../types';

/**
 * The control room's edit-policy notice.
 *
 * Exactly one variant renders, in this order: a super admin sees the
 * unrestricted notice, an operator inside the Tuesday window sees the open
 * window, and everyone else sees that editing is closed. The three are one
 * concern - the same sentence about the same rule - so they share a component
 * rather than being three blocks on the page.
 */
export default function ControlRoomPolicyNotice({
  canEdit,
  isTuesday,
  isSuperAdmin,
  lastWeekRange,
}: {
  canEdit: boolean;
  isTuesday: boolean;
  isSuperAdmin: boolean;
  lastWeekRange?: LastWeekRange;
}) {
  if (isSuperAdmin) {
    return (
      <Notice
        tone="info"
        icon="Lock"
        title="Super Admin Access"
        body="You can edit any attendance record at any time. All edits will be logged with your user ID."
      />
    );
  }

  if (canEdit && isTuesday) {
    return (
      <Notice
        tone="success"
        icon="CheckCircle2"
        title="Tuesday Edit Window Open"
        body={`You can edit attendance records from the previous week (${lastWeekRange?.display ?? 'the previous week'}) today only. This window closes at midnight.`}
      />
    );
  }

  if (canEdit) return null;

  return (
    <Notice
      tone="warning"
      icon="AlertTriangle"
      title="Editing Currently Disabled"
      body="Today is not Tuesday. Attendance records can only be edited on Tuesdays for the previous week's data. Please contact a Super Admin for emergency edits."
    />
  );
}

/** The three tones a policy notice may take. */
const NOTICE_TONES = {
  info: {
    panel: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
    icon: 'text-blue-600 dark:text-blue-400',
    title: 'text-blue-800 dark:text-blue-200',
    body: 'text-blue-700 dark:text-blue-300',
  },
  success: {
    panel: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
    icon: 'text-green-600 dark:text-green-400',
    title: 'text-green-800 dark:text-green-200',
    body: 'text-green-700 dark:text-green-300',
  },
  warning: {
    panel: 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800',
    icon: 'text-yellow-600 dark:text-yellow-400',
    title: 'text-yellow-800 dark:text-yellow-200',
    body: 'text-yellow-700 dark:text-yellow-300',
  },
} as const;

/** The shared notice frame, so the three variants cannot drift apart. */
function Notice({
  tone,
  icon,
  title,
  body,
}: {
  tone: keyof typeof NOTICE_TONES;
  icon: string;
  title: string;
  body: string;
}) {
  const styles = NOTICE_TONES[tone];

  return (
    <div className={`rounded-xl border p-4 ${styles.panel}`}>
      <div className="flex items-start gap-3">
        <IconMapper name={icon} size={20} className={`mt-0.5 shrink-0 ${styles.icon}`} />
        <div>
          <h4 className={`font-medium ${styles.title}`}>{title}</h4>
          <p className={`mt-1 text-sm ${styles.body}`}>{body}</p>
        </div>
      </div>
    </div>
  );
}
