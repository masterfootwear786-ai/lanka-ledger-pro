import { Activity } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  actionBadgeClass,
  actionLabel,
  activityAmount,
  describeActivity,
  formatActivityTime,
  formatMoney,
  groupActivityByDay,
  type ActivityEntry,
} from '@/lib/activityFeed';

interface ActivityFeedProps {
  entries: ActivityEntry[];
  showUser?: boolean;
  emptyText?: string;
  loading?: boolean;
}

/** Day-grouped timeline of activity rows, used by My Activity and the dashboards. */
export function ActivityFeed({
  entries,
  showUser = false,
  emptyText = 'Nothing here yet.',
  loading = false,
}: ActivityFeedProps) {
  if (loading) {
    return (
      <Card>
        <CardContent className="space-y-3 py-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (entries.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-10 text-center">
          <Activity className="mb-3 h-10 w-10 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        </CardContent>
      </Card>
    );
  }

  const groups = groupActivityByDay(entries);

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <div key={group.day} className="space-y-2">
          <p className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {group.day}
          </p>

          <Card>
            <CardContent className="divide-y divide-border/60 p-0">
              {group.entries.map((entry) => {
                const amount = activityAmount(entry);
                const who = entry.profile?.full_name?.trim();

                return (
                  <div key={entry.id} className="flex items-center gap-3 px-4 py-3">
                    <Badge className={`${actionBadgeClass(entry.action_type)} shrink-0 capitalize`}>
                      {actionLabel(entry.action_type)}
                    </Badge>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{describeActivity(entry)}</p>
                      {showUser && who && (
                        <p className="truncate text-xs text-muted-foreground">{who}</p>
                      )}
                    </div>

                    {amount !== null && (
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-green-600 dark:text-green-400">
                        {formatMoney(amount)}
                      </span>
                    )}

                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {formatActivityTime(entry.created_at)}
                    </span>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      ))}
    </div>
  );
}
