import { useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ActivityFeed } from '@/components/workspace/ActivityFeed';
import { describeActivity, type ActivityEntry } from '@/lib/activityFeed';

export default function ActivitySummaryDetails({ personal = false, title }: { personal?: boolean; title: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [entries, setEntries] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true); setError(''); setEntries([]);
      try {
        if (!user) throw new Error('Please sign in again.');
        const { data: profile, error: profileError } = await supabase.from('profiles').select('company_id').eq('id', user.id).single();
        if (profileError || !profile?.company_id) throw new Error('Unable to find your company.');
        const query = supabase.from('activity_logs').select('id, user_id, action_type, entity_type, entity_name, details, created_at').order('created_at', { ascending: false });
        const { data, error } = await (personal ? query.eq('user_id', user.id).limit(6) : query.eq('company_id', profile.company_id).limit(8));
        if (error) throw error;
        const rows = (data ?? []) as ActivityEntry[];
        if (!cancelled) setEntries(personal ? rows.filter(row => row.entity_type === 'items') : rows);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load activity.');
      } finally { if (!cancelled) setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, [user, personal, refresh]);

  const filtered = entries.filter(entry => describeActivity(entry).toLowerCase().includes(search.toLowerCase()));
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3"><Button variant="outline" size="icon" aria-label="Back" title="Back" onClick={() => navigate(-1)}><ArrowLeft className="h-4 w-4" /></Button><h1 className="text-2xl font-semibold">{title}</h1></div>
      <Button variant="outline" size="icon" aria-label="Refresh" title="Refresh" disabled={loading} onClick={() => setRefresh(value => value + 1)}><RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} /></Button>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-4 border-y py-4"><p><strong className="text-lg tabular-nums">{loading ? '—' : filtered.length}</strong> records</p><div className="relative w-full sm:w-72"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Search details" placeholder="Record name, number or action" className="pl-9" value={search} onChange={event => setSearch(event.target.value)} /></div></div>
    {error ? <div role="alert" className="text-destructive">{error}</div> : <ActivityFeed entries={filtered} loading={loading} emptyText={search ? 'No matching records.' : 'No recent activity.'} />}
  </div>;
}