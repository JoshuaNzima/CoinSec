import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { StatCard } from '@/Components/ui/StatCard';
import { StatGrid } from '@/Components/ui/page-container';
import type { EventSummary } from './types';

/**
 * The dashboard's KPI row.
 *
 * Two `StatGrid`s of four rather than one hand-rolled grid of eight, because a
 * grid is a `StatGrid` and a tile is a `StatCard` (design contract 2.2.4 /
 * 8.3 / 8.4). Every figure here comes from `BusinessDevController@index`;
 * none is computed in the browser, so the tiles cannot disagree with the
 * controller's own totals.
 *
 * The draft/expired tile carries two figures because they are two halves of
 * one question - "what is not live?" - and splitting them would push the row
 * to five tiles on a tier that holds four.
 */

/** Days the "upcoming" figure looks ahead, as the controller defines it. */
const UPCOMING_WINDOW = 'planned or confirmed, today onwards';

interface EventKpisProps {
  summary: EventSummary;
}

export function EventKpis({ summary }: EventKpisProps) {
  return (
    <>
      <StatGrid columns={4}>
        <StatCard
          icon={<IconMapper name="CalendarClock" size={20} />}
          title="Upcoming events"
          value={summary.upcoming_events}
          subtitle={UPCOMING_WINDOW}
          color="blue"
        />
        <StatCard
          icon={<IconMapper name="Wallet" size={20} />}
          title="Event revenue (this month)"
          value={summary.month_event_revenue}
          subtitle="Booked for the current month"
          color="emerald"
          isCurrency
        />
        <StatCard
          icon={<IconMapper name="Dog" size={20} />}
          title="K9 events (this month)"
          value={summary.k9_events_month}
          subtitle="Events running a K9 team"
          color="purple"
        />
        <StatCard
          icon={<IconMapper name="Shield" size={20} />}
          title="K9 units (this month)"
          value={summary.k9_units_month}
          subtitle="Dog and handler teams requested"
          color="cyan"
        />
      </StatGrid>

      <StatGrid columns={4}>
        <StatCard
          icon={<IconMapper name="MapPin" size={20} />}
          title="Active sites"
          value={summary.active_sites}
          subtitle="Sites currently served"
          color="rose"
        />
        <StatCard
          icon={<IconMapper name="FileCheck" size={20} />}
          title="Active contracts"
          value={summary.contracts_active}
          subtitle="Agreements in force"
          color="amber"
        />
        <StatCard
          icon={<IconMapper name="Users" size={20} />}
          title="Clients with events"
          value={summary.active_clients_with_events}
          subtitle="Distinct clients on the event book"
          color="indigo"
        />
        <StatCard
          icon={<IconMapper name="FileWarning" size={20} />}
          title="Draft / expired contracts"
          value={`${summary.contracts_draft} / ${summary.contracts_expired}`}
          subtitle="Not yet signed / past their end date"
          color="red"
        />
      </StatGrid>
    </>
  );
}

export default EventKpis;
