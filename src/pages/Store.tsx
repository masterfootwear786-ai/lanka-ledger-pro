import {
  ArrowRight,
  Boxes,
  ClipboardList,
  Package,
  PackageOpen,
  TrendingDown,
  Warehouse,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useUserPermissions, type ModuleName } from '@/hooks/useUserPermissions';
import { useWorkspaceStats } from '@/hooks/useWorkspaceStats';
import { ActionTiles, type ActionTileItem } from '@/components/workspace/ActionTiles';
import { ActivityFeed } from '@/components/workspace/ActivityFeed';
import { StatCard } from '@/components/workspace/StatCard';
import { WorkspaceHero } from '@/components/workspace/WorkspaceHero';

/** STORE workspace landing: inventory and stock management at a glance. */
export default function Store() {
  const navigate = useNavigate();
  const { canView } = useUserPermissions();
  const { items, companyActivity, myActivity, loading } = useWorkspaceStats();

  const tileItems: (ActionTileItem & { module: ModuleName; subModule?: string })[] = [
    {
      title: 'Items',
      description: 'Art numbers, colours, prices and stock flags',
      icon: Package,
      path: '/inventory/items',
      accent: 'primary',
      module: 'inventory',
      subModule: 'items',
    },
    {
      title: 'Stock Management',
      description: 'Stock by size for every art number',
      icon: Boxes,
      path: '/inventory/stock',
      accent: 'success',
      module: 'inventory',
      subModule: 'main_stock',
    },
    {
      title: 'Main Stock',
      description: 'What is held in the main store',
      icon: PackageOpen,
      path: '/inventory/main-stock',
      accent: 'secondary',
      module: 'inventory',
      subModule: 'main_stock',
    },
    {
      title: 'Lorry Stock',
      description: 'Stock carried on the lorries',
      icon: ClipboardList,
      path: '/inventory/lorry-stock',
      accent: 'warning',
      module: 'inventory',
      subModule: 'lorry_stock',
    },
    {
      title: 'Warehouse',
      description: 'Warehouse holdings and transfers',
      icon: Warehouse,
      path: '/inventory/warehouse',
      accent: 'dark',
      module: 'inventory',
      subModule: 'warehouse',
    },
    {
      title: 'Inventory Report',
      description: 'Valuation and movement summary',
      icon: TrendingDown,
      path: '/reports/inventory',
      accent: 'danger',
      module: 'reports',
      subModule: undefined,
    },
  ];

  const tiles: ActionTileItem[] = tileItems
    .filter((tile) => canView(tile.module, tile.subModule))
    .map(({ module, subModule, ...tile }) => tile);

  return (
    <div className="container mx-auto space-y-8 p-6">
      <WorkspaceHero
        title="Store"
        subtitle="Inventory and stock management — what you hold, where it is and what needs topping up."
        icon={PackageOpen}
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Active items"
          to={canView('inventory') ? '/inventory/items/active' : undefined}
          value={items.total}
          icon={Package}
          hint="Art numbers in use"
          loading={loading}
        />
        <StatCard
          label="Low stock"
          to={canView('inventory') ? '/inventory/items/low-stock' : undefined}
          value={items.lowStock}
          icon={TrendingDown}
          tone={items.lowStock > 0 ? 'warning' : 'success'}
          hint="At or below their threshold"
          loading={loading}
        />
        <StatCard
          label="Stock changes today"
          to="/store/item-changes"
          value={myActivity.filter((entry) => entry.entity_type === 'items').length}
          icon={Boxes}
          hint="Your edits to items"
          loading={loading}
        />
        <StatCard
          label="Recent activity"
          to="/store/recent-activity"
          value={companyActivity.length}
          icon={ArrowRight}
          hint="Latest store actions"
          loading={loading}
        />
      </div>

      <ActionTiles heading="Store areas" items={tiles} columns={3} />

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-foreground/80">My Activity</h2>
          <Button variant="ghost" size="sm" onClick={() => navigate('/my-activity')}>
            View all
            <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </div>

        <ActivityFeed
          entries={myActivity}
          loading={loading}
          emptyText="Your item and stock changes will show up here."
        />
      </div>
    </div>
  );
}
