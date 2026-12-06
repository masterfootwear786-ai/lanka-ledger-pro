import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Download,
  FilePlus2,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useUserRole } from '@/hooks/useUserRole';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StatCard } from '@/components/workspace/StatCard';
import {
  actionBadgeClass,
  actionLabel,
  activityAmount,
  areaLabel,
  daysAgoIso,
  formatMoney,
  startOfTodayIso,
  type ActivityEntry,
} from '@/lib/activityFeed';

const PAGE_SIZE = 50;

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

interface AuditRow extends ActivityEntry {
  person: string;
}

export default function ActivityLog() {
  const navigate = useNavigate();
  const { isAdmin, loading: roleLoading } = useUserRole();
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [people, setPeople] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [userFilter, setUserFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');
  const [areaFilter, setAreaFilter] = useState('all');
  const [range, setRange] = useState('7');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      const companyId = profile?.company_id;

      const [activity, staff] = await Promise.all([
        supabase
          .from('activity_logs')
          .select(
            'id, user_id, action_type, entity_type, entity_name, details, created_at, profiles(full_name, email)',
          )
          .eq('company_id', companyId ?? '')
          .gte('created_at', daysAgoIso(Number(range)))
          .order('created_at', { ascending: false })
          .limit(600),
        supabase
          .from('profiles')
          .select('id, full_name, email')
          .eq('company_id', companyId ?? '')
          .eq('active', true),
      ]);

      if (cancelled) return;

      const nameById = new Map<string, string>();
      (staff?.data ?? []).forEach((person: any) => {
        nameById.set(person.id, person.full_name?.trim() || person.email || 'Unknown');
      });

      setPeople(
        (staff?.data ?? []).map((person: any) => ({
          id: person.id,
          name: person.full_name?.trim() || person.email || 'Unknown',
        })),
      );

      setRows(
        ((activity?.data ?? []) as any[]).map((row) => ({
          ...row,
          profile: row.profiles,
          person: nameById.get(row.user_id) || 'Unknown',
        })),
      );
      setVisible(PAGE_SIZE);
      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [range]);

  const areas = useMemo(() => {
    const seen = new Map<string, string>();
    rows.forEach((row) => {
      if (row.entity_type) seen.set(row.entity_type, areaLabel(row.entity_type));
    });
    return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [rows]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    return rows.filter((row) => {
      if (userFilter !== 'all' && row.user_id !== userFilter) return false;
      if (actionFilter !== 'all' && row.action_type !== actionFilter) return false;
      if (areaFilter !== 'all' && row.entity_type !== areaFilter) return false;
      if (term) {
        const haystack = `${row.entity_name ?? ''} ${row.person} ${areaLabel(row.entity_type)}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [rows, userFilter, actionFilter, areaFilter, search]);

  const stats = useMemo(() => {
    const today = startOfTodayIso();
    const todays = rows.filter((row) => row.created_at >= today);
    const activeUsers = new Set(todays.map((row) => row.user_id)).size;

    return {
      actionsToday: todays.length,
      activeUsers,
      createsToday: todays.filter((row) => row.action_type === 'create').length,
      deletesToday: todays.filter((row) => row.action_type === 'delete').length,
    };
  }, [rows]);

  const exportCsv = () => {
    const header = ['When', 'Person', 'Action', 'Area', 'Record', 'Amount'];
    const lines = filtered.map((row) =>
      [
        new Date(row.created_at).toISOString(),
        row.person,
        actionLabel(row.action_type),
        areaLabel(row.entity_type),
        row.entity_name ?? '',
        activityAmount(row) ?? '',
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(','),
    );

    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `activity-log-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (roleLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  if (!isAdmin()) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Only administrators can view the company activity log.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="flex items-center gap-2 text-3xl font-bold">
              <Activity className="h-8 w-8" />
              Activity Log
            </h1>
            <p className="mt-2 text-muted-foreground">
              Who did what, and when — every create, change and removal.
            </p>
          </div>
        </div>

        <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0}>
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Actions today" value={stats.actionsToday} icon={Activity} />
        <StatCard label="People active today" value={stats.activeUsers} icon={Users} />
        <StatCard label="Created today" value={stats.createsToday} icon={FilePlus2} tone="success" />
        <StatCard label="Removed today" value={stats.deletesToday} icon={Trash2} tone="danger" />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Select value={userFilter} onValueChange={setUserFilter}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Person" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Everyone</SelectItem>
            {people.map((person) => (
              <SelectItem key={person.id} value={person.id}>
                {person.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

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
            placeholder="Search by person, record name or number"
            className="pl-9"
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">
              No activity matches these filters.
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>When</TableHead>
                    <TableHead>Person</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Area</TableHead>
                    <TableHead>Record</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.slice(0, visible).map((row) => {
                    const amount = activityAmount(row);
                    const when = new Date(row.created_at);

                    return (
                      <TableRow key={row.id}>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {when.toLocaleDateString('en-LK', { day: 'numeric', month: 'short' })}
                          <span className="ml-2 tabular-nums">
                            {when.toLocaleTimeString('en-LK', { hour: 'numeric', minute: '2-digit' })}
                          </span>
                        </TableCell>
                        <TableCell className="font-medium">{row.person}</TableCell>
                        <TableCell>
                          <Badge className={`${actionBadgeClass(row.action_type)} capitalize`}>
                            {actionLabel(row.action_type)}
                          </Badge>
                        </TableCell>
                        <TableCell className="capitalize">{areaLabel(row.entity_type)}</TableCell>
                        <TableCell className="max-w-[240px] truncate">
                          {row.entity_name || '—'}
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums">
                          {amount !== null ? formatMoney(amount) : '—'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {visible < filtered.length && (
                <div className="flex justify-center border-t p-4">
                  <Button variant="outline" onClick={() => setVisible((current) => current + PAGE_SIZE)}>
                    Show more ({filtered.length - visible} left)
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
