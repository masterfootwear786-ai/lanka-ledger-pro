import {
  ArrowRight,
  BriefcaseBusiness,
  LockKeyhole,
  LogOut,
  MessageSquareText,
  PackageOpen,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useProfile } from '@/hooks/useProfile';
import { useUserPermissions } from '@/hooks/useUserPermissions';
import { getWorkspaceLanding, WorkspaceId } from '@/lib/workspaces';
import { cn } from '@/lib/utils';
import vortexLogo from '@/assets/vortex-logo.png.asset.json';

const workspaceTiles: Array<{
  id: WorkspaceId;
  title: string;
  description: string;
  icon: typeof ShoppingCart;
  accent: string;
}> = [
  {
    id: 'sales',
    title: 'SALES',
    description: 'Orders, invoices, receipts and customers',
    icon: ShoppingCart,
    accent: 'bg-gradient-primary',
  },
  {
    id: 'store',
    title: 'STORE',
    description: 'Inventory and complete stock management',
    icon: PackageOpen,
    accent: 'bg-gradient-success',
  },
  {
    id: 'chat',
    title: 'CHAT',
    description: 'Messages, groups, calls and voice notes',
    icon: MessageSquareText,
    accent: 'bg-gradient-secondary',
  },
  {
    id: 'office',
    title: 'OFFICE',
    description: 'Orders, customers, invoices, expenses and reports',
    icon: BriefcaseBusiness,
    accent: 'bg-gradient-warning',
  },
  {
    id: 'admin',
    title: 'ADMIN',
    description: 'Full system access and administration',
    icon: ShieldCheck,
    accent: 'bg-gradient-dark',
  },
];

const WorkspaceSelector = () => {
  const navigate = useNavigate();
  const { signOut, user } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  const { selectWorkspace } = useWorkspace();
  const { isAdmin, loading: permissionsLoading, canAccessRoute } = useUserPermissions();

  const handleSelect = (workspace: WorkspaceId) => {
    if (workspace === 'admin' && !isAdmin) {
      toast.error('Admin access is available to administrators only.');
      return;
    }

    const landing = getWorkspaceLanding(workspace, isAdmin, canAccessRoute);
    if (!landing) {
      toast.error('No features have been assigned to you in this workspace.');
      return;
    }

    selectWorkspace(workspace);
    navigate(landing);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const loading = profileLoading || permissionsLoading;

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />
      <div className="pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />

      <header className="relative z-10 flex h-20 items-center justify-between border-b border-border/50 bg-background/80 px-5 backdrop-blur-xl md:px-10">
        <div className="flex items-center gap-3">
          <img src={vortexLogo.url} alt="VORTEX FOOTWEAR" className="h-11 w-11 rounded-xl object-contain" />
          <div>
            <p className="font-display text-lg font-bold leading-tight">VORTEX FOOTWEAR</p>
            <p className="text-xs text-muted-foreground">Business Management</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={handleSignOut} className="gap-2">
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Sign out</span>
        </Button>
      </header>

      <main className="relative z-10 mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-[1500px] flex-col justify-center px-5 py-10 md:px-10">
        <div className="mb-10 text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-primary">Choose your workspace</p>
          <h1 className="font-display text-3xl font-bold tracking-tight md:text-5xl">
            Welcome{profile?.full_name ? `, ${profile.full_name}` : ''}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted-foreground md:text-base">
            Select what you want to work on. Only the tools for that workspace will appear, and you can switch at any time.
          </p>
          {user?.email && <p className="mt-3 text-xs text-muted-foreground">Signed in as {user.email}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {workspaceTiles.map((tile) => {
            const locked = tile.id === 'admin' && !isAdmin;
            const landing = getWorkspaceLanding(tile.id, isAdmin, canAccessRoute);
            const unavailable = !loading && !locked && !landing;
            const disabled = loading || locked || unavailable;
            const Icon = tile.icon;

            return (
              <Card
                key={tile.id}
                className={cn(
                  'group relative overflow-hidden border-border/60 bg-card/90 shadow-lg transition-all duration-300',
                  !disabled && 'hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl',
                  disabled && 'opacity-60',
                )}
              >
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelect(tile.id)}
                  className="h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  aria-label={`${tile.title} workspace${locked ? ' - administrators only' : ''}`}
                >
                  <CardContent className="flex h-full min-h-64 flex-col p-6">
                    <div className={cn('mb-6 flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg', tile.accent)}>
                      <Icon className="h-7 w-7 text-primary-foreground" />
                    </div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-xl font-bold tracking-wide">{tile.title}</h2>
                      {locked && <LockKeyhole className="h-4 w-4 text-muted-foreground" />}
                    </div>
                    <p className="mt-3 text-sm leading-6 text-muted-foreground">{tile.description}</p>
                    <div className="mt-auto flex items-center justify-between pt-8 text-xs font-semibold uppercase tracking-wider">
                      <span className={disabled ? 'text-muted-foreground' : 'text-primary'}>
                        {loading ? 'Loading...' : locked ? 'Admins only' : unavailable ? 'No access assigned' : 'Open workspace'}
                      </span>
                      {!disabled && <ArrowRight className="h-4 w-4 text-primary transition-transform group-hover:translate-x-1" />}
                    </div>
                  </CardContent>
                </button>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
};

export default WorkspaceSelector;
