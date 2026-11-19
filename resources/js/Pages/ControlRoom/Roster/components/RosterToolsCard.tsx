import React from 'react';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';

// ===================================================================
// Roster tools panel (master Wave 3.1, Control Room cluster)
// ===================================================================
// The page's three secondary actions, so a phone operator scrolling past the
// calendar still has them within a thumb's reach without returning to the
// header. The third one crossed into the attendance module, so it lives here
// rather than in the header's action slot - a header action is for what the
// page itself creates.
// ===================================================================

export interface RosterToolsCardProps {
  /** Open the "add off day" dialog. */
  onAddOffDay: () => void;
  /** Open the quick manual roster entry dialog. */
  onQuickEntry: () => void;
  /** Leave for the attendance history screen. */
  onOpenAttendance: () => void;
}

export default function RosterToolsCard({ onAddOffDay, onQuickEntry, onOpenAttendance }: RosterToolsCardProps) {
  return (
    <Card className="p-4">
      <h2 className="text-lg font-bold text-gray-950 dark:text-white">Roster tools</h2>
      <div className="mt-3 grid gap-2">
        <Button type="button" variant="secondary" onClick={onAddOffDay} className="justify-start gap-2">
          <IconMapper name="CalendarOff" size={16} />
          Add off day
        </Button>
        <Button type="button" variant="secondary" onClick={onQuickEntry} className="justify-start gap-2">
          <IconMapper name="Zap" size={16} />
          Quick manual entry
        </Button>
        <Button type="button" variant="secondary" onClick={onOpenAttendance} className="justify-start gap-2">
          <IconMapper name="ClipboardList" size={16} />
          Attendance history
        </Button>
      </div>
    </Card>
  );
}
