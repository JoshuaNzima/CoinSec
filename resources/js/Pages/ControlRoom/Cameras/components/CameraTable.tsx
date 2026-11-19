import React from 'react';
import { router } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import CameraStatusBadge from './CameraStatusBadge';
import { cameraRoutes } from '../cameraRoutes';
import { siteLabel, timestampLabel } from '../cameraDisplay';
import type { CameraGroup } from '../cameraGrouping';
import type { CameraRow } from '../../types';

/**
 * The camera list as a table, with the phone layout beside it.
 *
 * Same contract as `CameraCardGrid`: the groups carry the headings, and an
 * ungrouped list is one group whose headings are empty - so the grouped and
 * ungrouped tables are this component with different input, not two components.
 *
 * A group or site heading becomes a full-width row of the table rather than a
 * separate table, which is what the original rendered and what keeps the
 * columns aligned down the whole page.
 */
interface CameraTableProps {
  groups: CameraGroup[];
}

/** One camera's row in the phone layout. */
function CameraListItem({ camera }: { camera: CameraRow }) {
  return (
    <div className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 break-words">{camera.name}</div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 break-words">
            {camera.site?.name ?? '-'}
          </div>
        </div>
        <CameraStatusBadge status={camera.status} />
      </div>

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Type</div>
          <div className="text-gray-700 dark:text-gray-200">{camera.type ?? '-'}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Location</div>
          <div className="text-gray-700 dark:text-gray-200 break-words">{camera.location ?? '-'}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Last Online</div>
          <div className="text-gray-700 dark:text-gray-200">{timestampLabel(camera.last_online)}</div>
        </div>
      </div>

      <Button
        variant="outline"
        className="mt-4 w-full"
        onClick={() => router.visit(cameraRoutes.show(camera.id))}
      >
        View
      </Button>
    </div>
  );
}

export function CameraTable({ groups }: CameraTableProps) {
  return (
    <>
      <div className="lg:hidden divide-y divide-gray-200 dark:divide-gray-800">
        {groups.map((group) => (
          <div key={group.key}>
            {group.title && (
              <div className="px-4 pt-3 text-sm font-semibold text-gray-900 dark:text-gray-100">{group.title}</div>
            )}

            {group.sites.map((site) => (
              <div key={site.key}>
                {site.title && (
                  <div className="px-4 pt-2 text-xs font-medium text-gray-600 dark:text-gray-300">{site.title}</div>
                )}
                {site.cameras.map((camera) => (
                  <CameraListItem key={camera.id} camera={camera} />
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="hidden lg:block overflow-x-auto">
        <Table className="min-w-[900px]">
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Site</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Last Online</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups.map((group) => (
              <React.Fragment key={group.key}>
                {group.title && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="bg-gray-50 dark:bg-gray-900/40 text-gray-900 dark:text-gray-100 font-semibold"
                    >
                      {group.title}
                    </TableCell>
                  </TableRow>
                )}

                {group.sites.map((site) => (
                  <React.Fragment key={site.key}>
                    {site.title && (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="bg-white dark:bg-gray-900/20 text-gray-700 dark:text-gray-200 font-medium"
                        >
                          {site.title}
                        </TableCell>
                      </TableRow>
                    )}

                    {site.cameras.map((camera) => (
                      <TableRow key={camera.id}>
                        <TableCell>{camera.name}</TableCell>
                        <TableCell>{camera.site?.name ?? siteLabel(camera.site)}</TableCell>
                        <TableCell>{camera.type ?? '-'}</TableCell>
                        <TableCell>
                          <CameraStatusBadge status={camera.status} />
                        </TableCell>
                        <TableCell>{camera.location ?? '-'}</TableCell>
                        <TableCell>{timestampLabel(camera.last_online)}</TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.visit(cameraRoutes.show(camera.id))}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </React.Fragment>
                ))}
              </React.Fragment>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

export default CameraTable;
