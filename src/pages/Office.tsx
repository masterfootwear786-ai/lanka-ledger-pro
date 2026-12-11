import {
  ArrowRight,
  BriefcaseBusiness,
  ClipboardList,
  CreditCard,
  FileText,
  PackageX,
  Receipt,
  Send,
  TrendingDown,
  Truck,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useUserPermissions, type ModuleName } from '@/hooks/useUserPermissions';
import { useWorkspaceStats } from '@/hooks/useWorkspaceStats';
import { ActionTiles, type ActionTileItem } from '@/components/workspace/ActionTiles';
import { ActivityFeed } from '@/components/workspace/ActivityFeed';
import { SUMMARY_PATHS } from '@/lib/workspaceSummary';
import { StatCard } from '@/components/workspace/StatCard';
import { WorkspaceHero } from '@/components/workspace/WorkspaceHero';

/** OFFICE workspace landing: orders, customers, money and reports in one place. */
export default function Office() {
  const navigate = useNavigate();
  const { canView } = useUserPermissions();
  const {
    invoicesToday,
    ordersToday,
    receiptsToday,
    companyActivity,
    myActivity,
    loading,
  } = useWorkspaceStats();

  const tileItems: (ActionTileItem & { module: ModuleName; subModule?: string })[] = [
    {
      title: 'Orders',
      description: 'Create and manage sales orders',
      icon: ClipboardList,
      path: '/sales/orders',
      accent: 'primary',
      module: 'sales',
      subModule: 'orders',
    },
    {
      title: 'Invoices',
      description: 'Raise and track sales invoices',
      icon: FileText,
      path: '/sales/invoices',
      accent: 'secondary',
      module: 'sales',
      subModule: 'invoices',
    },
    {
      title: 'Receipts',
      description: 'Record customer payments',
      icon: Receipt,
      path: '/sales/receipts',
      accent: 'success',
      module: 'sales',
      subModule: 'receipts',
    },
    {
      title: 'Customers',
      description: 'Customer records and contact details',
      icon: Users,
      path: '/sales/customers',
      accent: 'warning',
      module: 'customers',
      subModule: 'customers',
    },
    {
      title: 'Outstanding',
      description: 'Who owes what, and how much',
      icon: CreditCard,
      path: '/sales/customer-outstanding',
      accent: 'danger',
      module: 'customers',
      subModule: 'outstanding',
    },
    {
      title: 'Expenses & Other',
      description: 'Expenses, COGS and financial entries',
      icon: TrendingDown,
      path: '/accounting/expenses',
      accent: 'dark',
      module: 'accounting',
      subModule: 'expenses',
    },
    {
      title: 'Turns',
      description: 'Vehicle trips with routes and expenses',
      icon: Truck,
      path: '/accounting/turns',
      accent: 'secondary',
      module: 'accounting',
      subModule: 'turns',
    },
    {
      title: 'Return Notes',
      description: 'Process customer returns',
      icon: PackageX,
      path: '/sales/return-notes',
      accent: 'warning',
      module: 'sales',
      subModule: 'return_notes',
    },
    {
      title: 'Reports',
      description: 'Sales, ageing, profit and stock reports',
      icon: FileText,
      path: '/reports/all',
      accent: 'success',
      module: 'reports',
      subModule: 'all_reports',
    },
    {
      title: 'Send Documents',
      description: 'Send invoices and statements to customers',
      icon: Send,
      path: '/send-documents',
      accent: 'primary',
      module: 'send_documents',
      subModule: undefined,
    },
  ];

  const tiles: ActionTileItem[] = tileItems
    .filter((tile) => canView(tile.module, tile.subModule))
    .map(({ module, subModule, ...tile }) => tile);

  return (
    <div className="container mx-auto space-y-8 p-6">
      <WorkspaceHero
        title="Office"
        subtitle="The desk that keeps the business running — orders, customers, money and reports."
        icon={BriefcaseBusiness}
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Invoices today"
          to={canView('sales', 'invoices') ? SUMMARY_PATHS['invoices'] : undefined}
          value={invoicesToday.count}
          icon={FileText}
          hint={`Worth ${invoicesToday.total.toLocaleString('en-LK', { maximumFractionDigits: 0 })}`}
          loading={loading}
        />
        <StatCard
          label="Orders today"
          to={canView('sales', 'orders') ? SUMMARY_PATHS['orders'] : undefined}
          value={ordersToday}
          icon={ClipboardList}
          hint="New orders raised"
          loading={loading}
        />
        <StatCard
          label="Collections today"
          to={canView('sales', 'receipts') ? SUMMARY_PATHS['collections'] : undefined}
          value={receiptsToday.count}
          icon={Receipt}
          tone="success"
          hint={`Received ${receiptsToday.total.toLocaleString('en-LK', { maximumFractionDigits: 0 })}`}
          loading={loading}
        />
        <StatCard
          label="Company actions"
          to="/office/recent-activity"
          value={companyActivity.length}
          icon={ArrowRight}
          hint="Most recent activity"
          loading={loading}
        />
      </div>

      <ActionTiles heading="Office areas" items={tiles} columns={5} />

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
          emptyText="Your work across the office will show up here."
        />
      </div>
    </div>
  );
}
