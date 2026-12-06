import { Calendar, Clock } from 'lucide-react';
import { format } from 'date-fns';
import type { LucideIcon } from 'lucide-react';
import { useCompanyBrand } from '@/hooks/useCompanyBrand';
import { useLiveClock } from '@/components/workspace/StatCard';

interface WorkspaceHeroProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  children?: React.ReactNode;
}

/**
 * The header every workspace landing page opens with: who is signed in,
 * which company they work for, the date and a live clock.
 */
export function WorkspaceHero({ title, subtitle, icon: Icon, children }: WorkspaceHeroProps) {
  const { company, userName } = useCompanyBrand();
  const now = useLiveClock();

  return (
    <div className="relative overflow-hidden rounded-2xl border border-primary/10 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-6 md:p-8">
      <div className="absolute -right-32 -top-32 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
      <div className="absolute -bottom-24 -left-24 h-48 w-48 rounded-full bg-info/10 blur-3xl" />

      <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="rounded-xl bg-primary/15 p-2.5 text-primary">
                <Icon className="h-6 w-6" />
              </div>
            )}
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">
                Welcome back, {userName || 'there'}
              </p>
              <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">
                {title}
              </h1>
            </div>
          </div>

          {subtitle && <p className="max-w-xl text-sm text-muted-foreground">{subtitle}</p>}

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              {company?.logo_url ? (
                <img
                  src={company.logo_url}
                  alt={company.name || 'Company logo'}
                  className="h-8 w-8 rounded-lg bg-white object-contain ring-1 ring-primary/20"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-primary text-sm font-black text-primary-foreground">
                  V
                </div>
              )}
              <span className="text-sm font-medium text-foreground/80">
                {company?.name || 'VORTEX FOOTWEAR'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>{format(now, 'EEEE, MMMM d, yyyy')}</span>
            </div>
          </div>

          {children}
        </div>

        <div className="flex flex-col items-end gap-3">
          <div className="flex items-center gap-3 rounded-2xl border border-border/50 bg-background/80 px-5 py-3 shadow-lg backdrop-blur-md">
            <Clock className="h-5 w-5 text-primary" />
            <div className="flex flex-col">
              <span className="font-display text-3xl font-bold tabular-nums tracking-tight">
                {format(now, 'hh:mm:ss')}
              </span>
              <span className="text-xs uppercase tracking-wider text-muted-foreground">
                {format(now, 'a')}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-border/50 bg-background/50 px-4 py-2 text-sm text-muted-foreground backdrop-blur-sm">
            <div className="h-2 w-2 animate-pulse rounded-full bg-success" />
            System Online
          </div>
        </div>
      </div>
    </div>
  );
}
