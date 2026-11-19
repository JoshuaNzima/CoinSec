import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { toast } from 'react-hot-toast';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { safeRoute } from '@/utils/route';
import SupervisorRangeFilter from './SupervisorRangeFilter';
import SupervisorStats from './SupervisorStats';
import SupervisorAttendanceRecords from './SupervisorAttendanceRecords';
import SupervisorQuickLinks from './SupervisorQuickLinks';
import type { AbsenceLeader, AttendanceSummary, Paginated, SupervisorAttendanceRecord } from '@/types/reports';

/**
 * The supervisor surface: a date range over the caller's own guard pool, the
 * summary figures for that range, the records behind them, and the exports.
 *
 * This component owns the range selection because three parts of the surface
 * read it - the exports, the email dialog and the paginator - and it is the
 * single place the range is written back to the URL.
 */
export default function SupervisorDashboard({
  attendanceSummary,
  absenceLeaders,
  attendanceRecords,
  sitesCount,
  todayAttendanceCount,
  totalGuards,
  dateRange,
}: {
  attendanceSummary: AttendanceSummary;
  absenceLeaders: AbsenceLeader[];
  attendanceRecords: Paginated<SupervisorAttendanceRecord>;
  sitesCount: number;
  todayAttendanceCount: number;
  totalGuards: number;
  dateRange: { from: string; to: string };
}) {
  const [fromDate, setFromDate] = useState(dateRange.from);
  const [toDate, setToDate] = useState(dateRange.to);
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);

  const range = { from: fromDate, to: toDate };

  const present = Number(attendanceSummary.present ?? 0);
  const late = Number(attendanceSummary.late ?? 0);
  const absent = Number(attendanceSummary.absent ?? 0);
  const summaryTotal = present + late + absent;
  const attendanceRate = summaryTotal > 0 ? Math.round(((present + late) / summaryTotal) * 100) : 0;

  const applyRange = () => {
    router.get(safeRoute('supervisor.reports'), range, { preserveState: true, preserveScroll: true });
  };

  const goToPage = (page: number) => {
    router.get(safeRoute('supervisor.reports'), { ...range, page }, { preserveState: true, preserveScroll: true });
  };

  /**
   * Open an export in a new tab. Contract 5.2.3: an export button that
   * resolves to `'#'` would open a blank tab and look like it worked, so a
   * missing route is reported instead.
   */
  const openExport = (routeName: string) => {
    const url = safeRoute(routeName, range);
    if (url === '#') {
      toast.error('This export is unavailable right now.');
      return;
    }
    window.open(url, '_blank', 'noopener');
  };

  const submitEmail = (event: React.FormEvent) => {
    event.preventDefault();
    if (!email) return;

    setSending(true);
    router.post(
      safeRoute('supervisor.reports.email'),
      { email, ...range },
      {
        preserveState: true,
        preserveScroll: true,
        onSuccess: () => {
          toast.success(`Report sent to ${email}`);
          setShowEmailDialog(false);
          setEmail('');
          setSending(false);
        },
        onError: () => {
          toast.error('Failed to send report');
          setSending(false);
        },
      },
    );
  };

  return (
    <>
      <SupervisorRangeFilter
        from={fromDate}
        to={toDate}
        onFromChange={setFromDate}
        onToChange={setToDate}
        onApply={applyRange}
        onExportPdf={() => openExport('supervisor.reports.pdf')}
        onExportCsv={() => openExport('supervisor.reports.csv')}
        onEmail={() => setShowEmailDialog(true)}
      />

      <SupervisorStats
        totalGuards={totalGuards}
        sitesCount={sitesCount}
        todayAttendanceCount={todayAttendanceCount}
        attendanceRate={attendanceRate}
        summary={attendanceSummary}
        absenceLeaders={absenceLeaders}
      />

      <SupervisorAttendanceRecords records={attendanceRecords} onPageChange={goToPage} />

      <SupervisorQuickLinks />

      <Dialog open={showEmailDialog} onOpenChange={setShowEmailDialog}>
        <DialogContent size="lg">
          <form onSubmit={submitEmail}>
            <DialogHeader>
              <DialogTitle>Email Attendance Report</DialogTitle>
            </DialogHeader>

            <DialogBody>
              <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
                Send the attendance report for <strong>{fromDate}</strong> to <strong>{toDate}</strong> as a PDF
                attachment.
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="report-recipient-email">Recipient Email</Label>
                <Input
                  id="report-recipient-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@example.com"
                  required
                />
              </div>
            </DialogBody>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowEmailDialog(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={sending || !email}>
                {sending ? 'Sending' : 'Send Report'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
