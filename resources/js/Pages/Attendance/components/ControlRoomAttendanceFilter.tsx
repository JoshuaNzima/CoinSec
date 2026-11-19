import React from 'react';
import { Button } from '@/Components/ui/button';
import { Card, CardContent } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import type { AttendanceSiteOption, LastWeekRange } from '../types';

/**
 * The statuses the control room controller filters on - the full attendance
 * vocabulary, which is wider than the supervisor day's because Control Room
 * also edits leave and half days.
 */
const CONTROL_ROOM_STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
  { value: 'late', label: 'Late' },
  { value: 'half_day', label: 'Half Day' },
  { value: 'leave', label: 'Leave' },
] as const;

const selectClass =
  'w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg ' +
  'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 ' +
  'focus:ring-2 focus:ring-coin-500 text-sm';

/** A site option's label: the site, disambiguated by its client where sent. */
function siteLabel(site: AttendanceSiteOption): string {
  return site.client ? `${site.name} (${site.client.name})` : site.name;
}

/**
 * The control room's filter row: search, status, site and the date, all four
 * constrained to the previous week's edit window.
 */
export default function ControlRoomAttendanceFilter({
  search,
  status,
  siteId,
  date,
  sites,
  lastWeekRange,
  onSearchChange,
  onStatusChange,
  onSiteIdChange,
  onDateChange,
  onApply,
  onReset,
}: {
  search: string;
  status: string;
  siteId: string;
  date: string;
  sites: AttendanceSiteOption[];
  lastWeekRange?: LastWeekRange;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onSiteIdChange: (value: string) => void;
  onDateChange: (value: string) => void;
  onApply: () => void;
  onReset: () => void;
}) {
  return (
    <Card>
      <CardContent>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="space-y-1.5 sm:w-56">
            <Label htmlFor="control-room-attendance-search">Search Guard</Label>
            <Input
              id="control-room-attendance-search"
              type="text"
              value={search}
              placeholder="Name or Employee ID"
              onChange={(event) => onSearchChange(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && onApply()}
            />
          </div>

          <div className="space-y-1.5 sm:w-44">
            <Label htmlFor="control-room-attendance-status">Status</Label>
            <select
              id="control-room-attendance-status"
              value={status}
              onChange={(event) => onStatusChange(event.target.value)}
              className={selectClass}
            >
              {CONTROL_ROOM_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 sm:w-56">
            <Label htmlFor="control-room-attendance-site">Site</Label>
            <select
              id="control-room-attendance-site"
              value={siteId}
              onChange={(event) => onSiteIdChange(event.target.value)}
              className={selectClass}
            >
              <option value="">All Sites</option>
              {sites.map((site) => (
                <option key={site.id} value={site.id}>
                  {siteLabel(site)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 sm:w-44">
            <Label htmlFor="control-room-attendance-date">Date</Label>
            <Input
              id="control-room-attendance-date"
              type="date"
              value={date}
              min={lastWeekRange?.start}
              max={lastWeekRange?.end}
              onChange={(event) => onDateChange(event.target.value)}
            />
          </div>

          <div className="flex gap-2">
            <Button onClick={onApply}>Apply</Button>
            <Button variant="outline" onClick={onReset}>
              Reset
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
