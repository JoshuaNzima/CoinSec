import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';

// ===================================================================
// Balance explainer card (master Wave 3.1, Control Room)
// ===================================================================
// Both balance views carried their own copy of this card, with overlapping but
// different text: the all-supervisors page described the rules in the third
// person ("Control Room marks issues as resolved") and the individual page in
// the second ("You receive a monthly base amount"). The shell is shared; the
// sentences come in as items, so each page keeps its voice without keeping a
// second copy of the card.
// ===================================================================

interface Props {
  title?: string;
  /** One paragraph per rule, already written for the page that renders it. */
  items: React.ReactNode[];
}

export default function BalanceHowItWorksCard({ title = 'How it works', items }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
        {items.map((item, index) => (
          <p key={index}>{item}</p>
        ))}
      </CardContent>
    </Card>
  );
}
