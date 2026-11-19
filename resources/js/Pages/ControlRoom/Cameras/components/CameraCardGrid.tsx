import React from 'react';
import CameraCard from '../CameraCard';
import { countLabel } from '../cameraDisplay';
import type { CameraGroup } from '../cameraGrouping';

/**
 * The grid of camera cards, grouped or not.
 *
 * Both list modes read the same `CameraGroup[]` (see `cameraGrouping`): the
 * grouped list passes one block per company, the ungrouped list passes a single
 * block whose headings are empty, and the headings are what this component
 * leaves out in that case. That is the whole reason the grouping was moved out
 * of the page - the two modes were 90 lines of near-identical markup in
 * `Index.tsx`.
 */
interface CameraCardGridProps {
  groups: CameraGroup[];
}

export function CameraCardGrid({ groups }: CameraCardGridProps) {
  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <div key={group.key} className="space-y-3">
          {group.title && (
            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">{group.title}</div>
          )}

          {group.sites.map((site) => (
            <div
              key={site.key}
              className={
                site.title
                  ? 'rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/40'
                  : ''
              }
            >
              {site.title && (
                <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800">
                  <div className="text-sm font-medium text-gray-800 dark:text-gray-200">{site.title}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {countLabel(site.cameras.length, 'camera')}
                  </div>
                </div>
              )}

              <div className={site.title ? 'p-4' : ''}>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {site.cameras.map((camera) => (
                    <CameraCard key={camera.id} camera={camera} />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default CameraCardGrid;
