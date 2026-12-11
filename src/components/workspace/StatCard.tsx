import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

type Tone = 'default' | 'success' | 'warning' | 'danger' | 'info';

const TONE_TEXT: Record<Tone, string> = {
  default: 'text-foreground',
  success: 'text-green-600 dark:text-green-400',
  warning: 'text-amber-600 dark:text-amber-400',
  danger: 'text-red-600 dark:text-red-400',
  info: 'text-blue-600 dark:text-blue-400',
};

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  tone?: Tone;
  loading?: boolean;
  to?: string;
}

export function StatCard({ label, value, icon: Icon, hint, tone = 'default', loading, to }: StatCardProps) {
  const content = (
    <Card className={cn('h-full overflow-hidden', to && 'transition-colors hover:border-primary')}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
          <div className="rounded-lg bg-muted p-1.5 text-muted-foreground"><Icon className="h-4 w-4" /></div>
        </div>
        <div className={cn('mt-2 text-2xl font-bold tabular-nums', TONE_TEXT[tone])}>
          {loading ? <span className="inline-block h-7 w-16 animate-pulse rounded bg-muted" /> : value}
        </div>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
  if (to) return <Link to={to} aria-label={label} className="block h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">{content}</Link>;
  return (
    content
  );
}

/** Live clock used by every workspace header. */
export const useLiveClock = () => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return now;
};
