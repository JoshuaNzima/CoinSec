import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { formatCurrencyMWK } from '@/Components/format';
import type { SupervisorProfileRow } from '../incentiveTypes';

// ===================================================================
// Supervisor profiles card (master Wave 3.1, Control Room)
// ===================================================================
// The chips above the records table. The old markup rendered them even when the
// list was empty, which left a card with a heading, a count of zero and no body.
// It says so in words now.
// ===================================================================

interface Props {
  profiles: SupervisorProfileRow[];
}

export default function SupervisorProfilesCard({ profiles }: Props) {
  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="text-lg">Active supervisor profiles ({profiles.length})</CardTitle>
      </CardHeader>
      <CardContent>
        {profiles.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            No active supervisor profiles. A profile is what puts a supervisor on a monthly base.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {profiles.map((profile) => (
              <Badge
                key={profile.id}
                variant="outline"
                className="border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-800 dark:bg-purple-900/20 dark:text-purple-300"
              >
                {profile.guard_relation?.name ?? 'Unknown'}
                <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">
                  ({formatCurrencyMWK(profile.base_amount)}/mo)
                </span>
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
