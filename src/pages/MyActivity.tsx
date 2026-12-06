import { useEffect, useMemo, useState } from 'react';
import { Activity, CalendarClock, Layers, LogIn, Search } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ActivityFeed } from '@/components/workspace/ActivityFeed';
import { StatCard } from '@/components/workspace/StatCard';
import { WorkspaceHero } from '@/components/workspace/WorkspaceHero';
import {
  areaLabel,
  daysAgoIso,
  startOfTodayIso,
  type ActivityEntry,
} from '@/lib/activityFeed';

const RANGE_OPTIONS = [
  { value: '1', label: 'Today' },
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
];

const ACTION_OPTIONS = [
  { value: 'all', label: 'All actions' },
  { value: 'create', label: 'Created' },
  { value: 'update', label: 'Updated' },
  { value: 'delete', label: 'Deleted' },
  { value: 'login', label: 'Sign-ins' },
];

export default function MyActivity() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastSignIn, setLastSignIn] = useState<string | null>(null);
  const [actionFilter, setActionFilter] = useState('all');
  const [areaFilter, setAreaFilter] = useState('all');
  const [range, setRange] = useState('30');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!user) {
        setEntries([]);
        setLoading(false);
        return;
      }

      setLoading(true);

      const [activity, login] = await Promise.all([
        supabase
          .from('activity_logs')
          .select('id, user_id, action_type, entity_type, entity_name, details, created_at')
          .eq('user_id', user.id)
          .gte('created_at', daysAgoIso(Number(range)))
          .order('created_at', { ascending: false })
          .limit(400),
        supabase
          .from('login_history')
          .select('login_at')
          .eq('user_id', user.id)
          .order('login_at', { ascending: false })
          .limit(1),
      ]);

      if (cancelled) return;
      setEntries((activity?.data ?? []) as ActivityEntry[]);
      setLastSignIn(login?.data?.[0]?.login_at ?? null);
      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [user, range]);

  const areas = useMemo(() => {
    const seen = new Map<string, string>();
    entries.forEach((entry) => {
      if (entry.entity_type) seen.set(entry.entity_type, areaLabel(entry.entity_type));
    });
    return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [entries]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    return entries.filter((entry) => {
      if (actionFilter !== 'all' && entry.action_type !== actionFilter) return false;
      if (areaFilter !== 'all' && entry.entity_type !== areaFilter) return false;
      if (term) {
        const haystack = `${entry.entity_name ?? ''} ${areaLabel(entry.entity_type)}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [entries, actionFilter, areaFilter, search]);

  const stats = useMemo(() => {
    const today = startOfTodayIso();
    const week = daysAgoIso(7);
    const todayCount = entries.filter((entry) => entry.created_at >= today).length;
    const weekCount = entries.filter((entry) => entry.created_at >= week).length;
    const areasTouched = new Set(entries.map((entry) => entry.entity_type).filter(Boolean)).size;

    return { todayCount, weekCount, areasTouched };
  }, [entries]);

  return (
    <div className="container mx-auto space-y-8 p-6">
      <WorkspaceHero
        title="My Activity"
        subtitle="Everything you have done in the system, in one timeline."
        icon={Activity}
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Today" value={stats.todayCount} icon={Activity} hint="Actions you took" />
        <StatCard label="This week" value={stats.weekCount} icon={CalendarClock} hint="Last 7 days" />
        <StatCard label="Areas used" value={stats.areasTouched} icon={Layers} hint="Different record types" />
        <StatCard
          label="Last sign-in"
          value={lastSignIn ? new Date(lastSignIn).toLocaleDateString('en-LK', { day: 'numeric', month: 'short' }) : '—'}
          icon={LogIn}
          hint={lastSignIn ? new Date(lastSignIn).toLocaleTimeString('en-LK', { hour: 'numeric', minute: '2-digit' }) : 'No record'}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Action" />
          </SelectTrigger>
          <SelectContent>
            {ACTION_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={areaFilter} onValueChange={setAreaFilter}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Area" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All areas</SelectItem>
            {areas.map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={range} onValueChange={setRange}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Range" />
          </SelectTrigger>
          <SelectContent>
            {RANGE_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by record name or number"
            className="pl-9"
          />
        </div>

        <Button
          variant="outline"
          onClick={() => {
            setActionFilter('all');
            setAreaFilter('all');
            setSearch('');
          }}
        >
          Clear filters
        </Button>
      </div>

      <ActivityFeed
        entries={filtered}
        loading={loading}
        emptyText={
          entries.length === 0
            ? 'Your activity will appear here as you work — creating invoices, orders, receipts and more.'
            : 'No activity matches these filters.'
        }
      />
    </div>
  );
}
