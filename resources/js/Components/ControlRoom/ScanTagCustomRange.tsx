import React, { useEffect, useState } from 'react';
import { Input } from '@/Components/ui/input';

interface ScanTagCustomRangeProps {
  from: string | null;
  to: string | null;
  onChange: (range: { from: string; to: string }) => void;
}

/**
 * The two date inputs behind the `custom` preset.
 *
 * The server rejects a custom range that is missing a bound, so navigation
 * only fires once both dates are present and ordered - a half-filled range
 * would otherwise be an error the operator did not ask for.
 */
export function ScanTagCustomRange({ from, to, onChange }: ScanTagCustomRangeProps) {
  const [start, setStart] = useState(from ?? '');
  const [end, setEnd] = useState(to ?? '');

  useEffect(() => {
    setStart(from ?? '');
  }, [from]);

  useEffect(() => {
    setEnd(to ?? '');
  }, [to]);

  const isComplete = Boolean(start && end);
  const isOrdered = isComplete && start <= end;

  const apply = (nextStart: string, nextEnd: string) => {
    if (nextStart && nextEnd && nextStart <= nextEnd) {
      onChange({ from: nextStart, to: nextEnd });
    }
  };

  return (
    <div>
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
        Custom range
      </span>
      <div className="grid grid-cols-2 gap-2">
        <Input
          type="date"
          value={start}
          aria-label="Range start"
          onChange={(event) => {
            setStart(event.target.value);
            apply(event.target.value, end);
          }}
        />
        <Input
          type="date"
          value={end}
          aria-label="Range end"
          onChange={(event) => {
            setEnd(event.target.value);
            apply(start, event.target.value);
          }}
        />
      </div>
      {!isComplete ? (
        <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
          Pick a start and an end date to apply the range.
        </p>
      ) : null}
      {isComplete && !isOrdered ? (
        <p className="mt-1 text-xs text-red-700 dark:text-red-300">The start date must come before the end date.</p>
      ) : null}
    </div>
  );
}

export default ScanTagCustomRange;
