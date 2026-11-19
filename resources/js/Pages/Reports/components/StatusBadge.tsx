import React from 'react';
import { Badge } from '@/Components/ui/badge';
import { humaniseStatus, statusVariant } from './statusTone';

/**
 * A status / severity / type chip (design contract 6.2.2: a status column is a
 * `Badge`).
 *
 * The variant map and the label humaniser live in `statusTone.ts`, so this
 * module exports its component and nothing else - a non-component export
 * turns off React Fast Refresh for the file, which the lint ratchet rejects.
 *
 * `label` overrides the humanised value.
 */
export default function StatusBadge({ value, label }: { value: string; label?: string }) {
  return <Badge variant={statusVariant(value)}>{label ?? humaniseStatus(value)}</Badge>;
}
