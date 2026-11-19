import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { zoneRoutes } from './zoneRoutes';
import type {
  ZoneAssignmentFormData,
  ZoneAssignmentRow,
  ZoneEndAssignmentFormData,
  ZoneGuardOption,
  ZoneRef,
  ZoneSiteOption,
} from '../types';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import EndAssignmentDialog from './components/EndAssignmentDialog';


const FIELD_CLASS = 'w-full border rounded-md p-2 bg-white dark:bg-gray-800 dark:border-gray-600';

/** Today, as the date inputs' default value. */
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

interface ZoneAssignProps {
  zone: ZoneRef;
  sites?: ZoneSiteOption[];
  guards?: ZoneGuardOption[];
  assignments?: ZoneAssignmentRow[];
}

/**
 * Assign Guards - the per-zone guard assignment page.
 *
 * It carries both writes: the header form creates an assignment, and the "End
 * Assignment" dialog on each active row closes one. The controller maps each
 * assignment to a flat `{ id, guard, site, start_date }` shape, so the row here
 * reads `assignment.guard?.name` rather than walking the relation.
 */
export default function ZoneAssign({ zone, sites = [], guards = [], assignments = [] }: ZoneAssignProps) {
  const { data, setData, post, processing, reset, errors } = useForm<ZoneAssignmentFormData>({
    guard_id: '',
    client_site_id: '',
    start_date: '',
  });

  const endForm = useForm<ZoneEndAssignmentFormData>({ end_date: today() });
  const [endingAssignment, setEndingAssignment] = React.useState<ZoneAssignmentRow | null>(null);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    post(zoneRoutes.storeAssignment(zone.id), { onSuccess: () => reset() });
  };

  const onEndSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!endingAssignment) return;
    endForm.post(zoneRoutes.endAssignment(zone.id, endingAssignment.id), {
      onSuccess: () => {
        setEndingAssignment(null);
        endForm.reset('end_date');
      },
    });
  };

  return (
    <AuthenticatedLayout header={`Assign Guards • ${zone.name}`}>
      <Head title={`Assign Guards • ${zone.name}`} />
      <PageContainer>
        <PageHeader title={`Assign Guards • ${zone.name}`} />
      <div className="space-y-4">
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Assign Guards to {zone.name}</h3>
              <Link
                href={zoneRoutes.index()}
                className="text-sm text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
              >
                Back to Zones
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <form className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end" onSubmit={onSubmit}>
              <div>
                <label className="block text-sm font-medium mb-1">Guard</label>
                <select
                  value={data.guard_id}
                  onChange={(e) => setData('guard_id', e.target.value)}
                  className={FIELD_CLASS}
                >
                  <option value="">Select guard</option>
                  {guards.map((guard) => (
                    <option key={guard.id} value={guard.id}>
                      {guard.name}
                    </option>
                  ))}
                </select>
                {errors.guard_id && <p className="text-sm text-red-600 mt-1">{errors.guard_id}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Site</label>
                <select
                  value={data.client_site_id}
                  onChange={(e) => setData('client_site_id', e.target.value)}
                  className={FIELD_CLASS}
                >
                  <option value="">Select site</option>
                  {sites.map((site) => (
                    <option key={site.id} value={site.id}>
                      {site.name}
                    </option>
                  ))}
                </select>
                {errors.client_site_id && <p className="text-sm text-red-600 mt-1">{errors.client_site_id}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Start Date</label>
                <input
                  type="date"
                  value={data.start_date}
                  onChange={(e) => setData('start_date', e.target.value)}
                  className={FIELD_CLASS}
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={processing}>
                  Assign
                </Button>
                <Button type="button" variant="outline" onClick={() => reset()}>
                  Reset
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Active Assignments</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {assignments.length === 0 && (
                <div className="text-sm text-gray-500">No active assignments in this zone.</div>
              )}
              {assignments.map((assignment) => (
                <div
                  key={assignment.id}
                  className="flex items-center justify-between p-3 border rounded-md dark:border-gray-600"
                >
                  <div>
                    <div className="font-medium">{assignment.guard?.name}</div>
                    <div className="text-xs text-gray-500">
                      {assignment.site?.name} • since {assignment.start_date}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      setEndingAssignment(assignment);
                      endForm.setData('end_date', today());
                    }}
                  >
                    End Assignment
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <EndAssignmentDialog
          assignment={endingAssignment}
          endDate={endForm.data.end_date}
          error={endForm.errors.end_date}
          processing={endForm.processing}
          onEndDateChange={(value) => endForm.setData('end_date', value)}
          onClose={() => setEndingAssignment(null)}
          onSubmit={onEndSubmit}
        />
      </div>
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
