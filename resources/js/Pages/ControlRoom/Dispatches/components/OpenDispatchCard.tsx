import React from 'react';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import IconMapper from '@/Components/IconMapper';
import {
  dispatchStatusClasses,
  dispatchStatusLabel,
  driverName,
  formatDispatchDateTime,
  formatFuelLevel,
  formatOdometer,
  vehicleModel,
  vehicleTag,
} from '../dispatchDisplay';
import type { DispatchOpenRow } from '../dispatchTypes';

// ===================================================================
// One open dispatch (master Wave 3.1, Control Room cluster)
// ===================================================================
// The old page built this card inline inside a `.map` in the page body, with
// `d.vehicle?.tag`, `d.driver?.name || '—'` and `d.dispatched_at || '—'` spelled
// out at the call site. Lifted out so the open list composes one component per
// card and every string derivation has one home (design contract 3.3, standard S2).
// ===================================================================

export interface OpenDispatchCardProps {
  dispatch: DispatchOpenRow;
  onRecordReturn: (dispatchId: number) => void;
}

export default function OpenDispatchCard({ dispatch, onRecordReturn }: OpenDispatchCardProps) {
  const model = vehicleModel(dispatch.vehicle);

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
            {vehicleTag(dispatch.vehicle)}
          </div>
          {model ? <div className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">{model}</div> : null}
        </div>
        <Badge className={dispatchStatusClasses('dispatched')}>{dispatchStatusLabel('dispatched')}</Badge>
      </div>

      <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 text-xs sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-gray-500 dark:text-gray-400">Driver</dt>
          <dd className="break-words text-gray-700 dark:text-gray-200">{driverName(dispatch.driver)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-gray-500 dark:text-gray-400">Dispatched</dt>
          <dd className="text-gray-700 dark:text-gray-200">{formatDispatchDateTime(dispatch.dispatched_at)}</dd>
        </div>
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Odometer out</dt>
          <dd className="text-gray-700 dark:text-gray-200">{formatOdometer(dispatch.odometer_out)}</dd>
        </div>
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Fuel out</dt>
          <dd className="text-gray-700 dark:text-gray-200">{formatFuelLevel(dispatch.fuel_level_out)}</dd>
        </div>
      </dl>

      {dispatch.purpose ? (
        <div className="mt-3 text-xs">
          <div className="text-gray-500 dark:text-gray-400">Purpose</div>
          <div className="break-words text-gray-700 dark:text-gray-200">{dispatch.purpose}</div>
        </div>
      ) : null}

      <Button
        variant="outline"
        className="mt-4 w-full gap-1"
        onClick={() => onRecordReturn(dispatch.id)}
      >
        <IconMapper name="Undo2" size={16} />
        Record Return
      </Button>
    </Card>
  );
}
