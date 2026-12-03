import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import IconMapper from '@/Components/IconMapper';
import DatePicker from '@/Components/DatePicker';
import Select from '@/Components/Select';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Skeleton } from '@/Components/ui/skeleton';
import { safeRoute } from '@/utils/route';
import ReportGeneratorTable from './ReportGeneratorTable';
import { generatorFilterVisibility } from './reportColumns';
import type { GeneratedReportRow, ReportGuardOption, ReportSiteOption, ReportTypeOption } from '@/types/reports';

/**
 * The custom report generator - the one block every mode with `reportTypes`
 * shares.
 *
 * The page supplies the option lists; the generator owns the selection, the
 * POST and the result. The result table is `ReportGeneratorTable`, which reads
 * the selected type's column spec, so this file has no per-report-type markup.
 *
 * Every mode that reaches the POST is authorised by the `reports.generate`
 * route's own role list, so the generator never hides itself behind a client
 * role check it cannot enforce.
 */
export default function ReportGenerator({
  reportTypes,
  guards,
  sites,
}: {
  reportTypes: ReportTypeOption[];
  guards: ReportGuardOption[];
  sites: ReportSiteOption[];
}) {
  const [selectedReport, setSelectedReport] = useState('');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [guardId, setGuardId] = useState('');
  const [siteId, setSiteId] = useState('');
  const [rows, setRows] = useState<GeneratedReportRow[] | null>(null);
  const [loading, setLoading] = useState(false);

  const filters = generatorFilterVisibility(selectedReport);
  const canGenerate = Boolean(selectedReport && startDate && endDate && startDate <= endDate) && !loading;

  const toLocalDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const generateReport = async () => {
    if (!selectedReport || !startDate || !endDate || endDate < startDate) return;
    setLoading(true);
    try {
      const response = await axios.post(safeRoute('reports.generate'), {
        type: selectedReport,
        start_date: toLocalDate(startDate),
        end_date: toLocalDate(endDate),
        guard_id: guardId || undefined,
        site_id: siteId || undefined,
      });
      setRows(response.data as GeneratedReportRow[]);
    } catch (error) {
      console.error('Error generating report:', error);
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      toast.error(message || 'Failed to generate report');
      setRows(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="BarChart3" size={20} className="text-coin-500" />
          Custom Report Generator
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label="Report Type"
            value={selectedReport}
            onChange={(e) => {
              setSelectedReport(e.target.value);
              setRows(null);
            }}
            required
          >
            <option value="">Select a report</option>
            {reportTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </Select>

          <DatePicker
            label="Start Date"
            selected={startDate}
            onChange={(date) => {
              setStartDate(date);
              setRows(null);
            }}
            required
          />

          <DatePicker
            label="End Date"
            selected={endDate}
            onChange={(date) => {
              setEndDate(date);
              setRows(null);
            }}
            minDate={startDate}
            required
          />

          {filters.guard && (
            <Select label="Guard" value={guardId} onChange={(e) => setGuardId(e.target.value)}>
              <option value="">All Guards</option>
              {guards.map((guard) => (
                <option key={guard.id} value={guard.id}>
                  {guard.name}
                </option>
              ))}
            </Select>
          )}

          {filters.site && (
            <Select label="Site" value={siteId} onChange={(e) => setSiteId(e.target.value)}>
              <option value="">All Sites</option>
              {sites.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.name}
                </option>
              ))}
            </Select>
          )}
        </div>

        <div className="flex justify-end">
          <Button className="w-full sm:w-auto" onClick={generateReport} disabled={!canGenerate}>
            <IconMapper name="FileSearch" size={16} className="mr-2" />
            {loading ? 'Generating' : 'Generate Report'}
          </Button>
        </div>

        {loading && (
          <div className="space-y-2" aria-hidden="true">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}

        {!loading && rows && <ReportGeneratorTable reportType={selectedReport} rows={rows} />}
      </CardContent>
    </Card>
  );
}
