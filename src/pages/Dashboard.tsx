import {
  ArrowRight,
  Boxes,
  Briefcase,
  ClipboardList,
  Database,
  FileText,
  PackageX,
  Receipt,
  ScrollText,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useWorkspaceStats } from "@/hooks/useWorkspaceStats";
import { ActionTiles, type ActionTileItem } from "@/components/workspace/ActionTiles";
import { ActivityFeed } from "@/components/workspace/ActivityFeed";
import { SUMMARY_PATHS } from '@/lib/workspaceSummary';
import { StatCard } from "@/components/workspace/StatCard";
import { WorkspaceHero } from "@/components/workspace/WorkspaceHero";

/** ADMIN workspace landing: the whole system in one screen. */
export default function Dashboard() {
  const navigate = useNavigate();
  const {
    invoicesToday,
    ordersToday,
    receiptsToday,
    items,
    companyActivity,
    loading,
  } = useWorkspaceStats();

  const quickActions: ActionTileItem[] = [
    {
      title: "Create Invoice",
      description: "Generate new sales invoice",
      icon: FileText,
      accent: "primary",
      path: "/sales/invoices",
    },
    {
      title: "Create Order",
      description: "Start a new sales order",
      icon: ClipboardList,
      accent: "success",
      path: "/sales/orders",
    },
    {
      title: "Add Receipt",
      description: "Record customer payment",
      icon: Receipt,
      accent: "secondary",
      path: "/sales/receipts",
    },
    {
      title: "Return Note",
      description: "Process customer returns",
      icon: PackageX,
      accent: "warning",
      path: "/sales/return-notes",
    },
    {
      title: "Add Customer",
      description: "Register new customer",
      icon: Users,
      accent: "danger",
      path: "/sales/customers",
    },
    {
      title: "Users & Permissions",
      description: "People, roles and what they may do",
      icon: Shield,
      accent: "dark",
      path: "/settings/users",
    },
    {
      title: "Company",
      description: "Company details, logo and protection rules",
      icon: Briefcase,
      accent: "primary",
      path: "/settings/company",
    },
    {
      title: "Activity Log",
      description: "Who did what, and when",
      icon: ScrollText,
      accent: "secondary",
      path: "/settings/activity-log",
    },
    {
      title: "Stock & Items",
      description: "Inventory and complete stock management",
      icon: Boxes,
      accent: "success",
      path: "/store",
    },
    {
      title: "Reports",
      description: "Sales, ageing, profit and stock reports",
      icon: FileText,
      accent: "warning",
      path: "/reports/all",
    },
    {
      title: "Trash",
      description: "Restore records that were removed",
      icon: Trash2,
      accent: "danger",
      path: "/settings/trash",
    },
    {
      title: "Backup & Restore",
      description: "Protect the company's data",
      icon: Database,
      accent: "dark",
      path: "/settings/backup",
    },
  ];

  return (
    <div className="space-y-8">
      <WorkspaceHero
        title="Administration"
        subtitle="Full system access: every area of the business, plus who did what and when."
        icon={Shield}
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Invoices today"
          to={true ? SUMMARY_PATHS['invoices'] : undefined}
          value={invoicesToday.count}
          icon={FileText}
          hint={`Worth ${invoicesToday.total.toLocaleString("en-LK", { maximumFractionDigits: 0 })}`}
          loading={loading}
        />
        <StatCard
          label="Orders today"
          to={true ? SUMMARY_PATHS['orders'] : undefined}
          value={ordersToday}
          icon={ClipboardList}
          hint="New orders raised"
          loading={loading}
        />
        <StatCard
          label="Collections today"
          to={true ? SUMMARY_PATHS['collections'] : undefined}
          value={receiptsToday.count}
          icon={Receipt}
          tone="success"
          hint={`Received ${receiptsToday.total.toLocaleString("en-LK", { maximumFractionDigits: 0 })}`}
          loading={loading}
        />
        <StatCard
          label="Low stock items"
          to={true ? SUMMARY_PATHS['low-stock'] : undefined}
          value={items.lowStock}
          icon={Boxes}
          tone={items.lowStock > 0 ? "warning" : "success"}
          hint={`${items.total} active items`}
          loading={loading}
        />
      </div>

      <ActionTiles items={quickActions} />

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-foreground/80">
            Company Activity
          </h2>
          <Button variant="ghost" size="sm" onClick={() => navigate("/settings/activity-log")}>
            View full log
            <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </div>

        <ActivityFeed
          entries={companyActivity}
          showUser
          loading={loading}
          emptyText="Activity across the company will appear here as people work."
        />
      </div>
    </div>
  );
}
