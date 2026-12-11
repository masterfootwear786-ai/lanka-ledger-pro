import {
  ArrowRight,
  Boxes,
  ClipboardList,
  CreditCard,
  FileText,
  PackageX,
  Receipt,
  ShoppingCart,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useUserPermissions, type ModuleName } from "@/hooks/useUserPermissions";
import { useWorkspaceStats } from "@/hooks/useWorkspaceStats";
import { ActionTiles, type ActionTileItem } from "@/components/workspace/ActionTiles";
import { ActivityFeed } from "@/components/workspace/ActivityFeed";
import { SUMMARY_PATHS } from '@/lib/workspaceSummary';
import { StatCard } from "@/components/workspace/StatCard";
import { WorkspaceHero } from "@/components/workspace/WorkspaceHero";
import { ChequeDueNotice } from "@/components/cheques/ChequeDueNotice";
import { useCustomerChequeDueSoon } from "@/hooks/useChequeDueSoon";

export default function Sales() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { canView } = useUserPermissions();
  const {
    invoicesToday,
    ordersToday,
    receiptsToday,
    items,
    myActivity,
    loading,
  } = useWorkspaceStats();
  const customerCheques = useCustomerChequeDueSoon();

  const quickActionItems: (ActionTileItem & { module: ModuleName; subModule?: string })[] = [
    {
      title: "Create Invoice",
      description: "Generate new sales invoice",
      icon: FileText,
      accent: "primary",
      path: "/sales/invoices",
      module: "sales",
      subModule: "invoices",
    },
    {
      title: "Create Order",
      description: "Start a new sales order",
      icon: ClipboardList,
      accent: "success",
      path: "/sales/orders",
      module: "sales",
      subModule: "orders",
    },
    {
      title: "Add Receipt",
      description: "Record customer payment",
      icon: Receipt,
      accent: "secondary",
      path: "/sales/receipts",
      module: "sales",
      subModule: "receipts",
    },
    {
      title: "Return Note",
      description: "Process customer returns",
      icon: PackageX,
      accent: "warning",
      path: "/sales/return-notes",
      module: "sales",
      subModule: "return_notes",
    },
    {
      title: "Add Customer",
      description: "Register new customer",
      icon: Users,
      accent: "danger",
      path: "/sales/customers",
      module: "customers",
      subModule: "customers",
    },
    {
      title: "Check Stock",
      description: "See available stock by Art No and size",
      icon: Boxes,
      accent: "dark",
      path: "/sales/stock",
      module: "sales",
      subModule: undefined,
    },
  ];

  const quickActions: ActionTileItem[] = quickActionItems
    .filter((action) => canView(action.module, action.subModule))
    .map(({ module, subModule, ...tile }) => tile);

  const salesModules = [
    {
      title: "Stock",
      description: "Check available stock by Art No and size",
      icon: Boxes,
      path: "/sales/stock",
      color: "text-emerald-500",
    },
    {
      title: t("sales.invoices"),
      description: "Create and manage sales invoices",
      icon: FileText,
      path: "/sales/invoices",
      color: "text-blue-500",
    },
    {
      title: t("sales.orders"),
      description: "Create and manage sales orders",
      icon: ClipboardList,
      path: "/sales/orders",
      color: "text-indigo-500",
    },
    {
      title: t("sales.receipts"),
      description: "Record customer payments",
      icon: Receipt,
      path: "/sales/receipts",
      color: "text-purple-500",
    },
    {
      title: "Cheques",
      description: "View and manage cheque payments",
      icon: CreditCard,
      path: "/sales/cheques",
      color: "text-orange-500",
    },
    {
      title: t("sales.customers"),
      description: "Manage customer information",
      icon: Users,
      path: "/sales/customers",
      color: "text-green-500",
    },
  ];

  return (
    <div className="container mx-auto space-y-8 p-6">
      <WorkspaceHero
        title="Sales"
        subtitle="Orders, invoices, receipts and customers — everything you need to close the sale."
        icon={ShoppingCart}
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Invoices today"
          to={canView('sales', 'invoices') ? SUMMARY_PATHS['invoices'] : undefined}
          value={invoicesToday.count}
          icon={FileText}
          hint={`Worth ${invoicesToday.total.toLocaleString("en-LK", { maximumFractionDigits: 0 })}`}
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
          hint={`Received ${receiptsToday.total.toLocaleString("en-LK", { maximumFractionDigits: 0 })}`}
          loading={loading}
        />
        <StatCard
          label="Low stock items"
          to={canView('sales') ? SUMMARY_PATHS['low-stock'] : undefined}
          value={items.lowStock}
          icon={Boxes}
          tone={items.lowStock > 0 ? "warning" : "success"}
          hint="Check before promising"
          loading={loading}
        />
      </div>

      <ActionTiles items={quickActions} />

      <ChequeDueNotice
        items={customerCheques.items}
        labelOf={(cheque) => cheque.party_name}
        docNoOf={(cheque) => cheque.doc_no}
        title="Customer cheque dates to watch"
      />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {salesModules.map((module) => (
          <div
            key={module.path}
            className="cursor-pointer rounded-xl border bg-card p-5 shadow-sm transition-shadow hover:shadow-lg"
            onClick={() => navigate(module.path)}
          >
            <div className="flex items-center gap-3">
              <div className={`rounded-lg bg-muted p-2.5 ${module.color}`}>
                <module.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-semibold">{module.title}</h3>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{module.description}</p>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-foreground/80">My Activity</h2>
          <Button variant="ghost" size="sm" onClick={() => navigate("/my-activity")}>
            View all
            <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </div>

        <ActivityFeed
          entries={myActivity}
          loading={loading}
          emptyText="Your invoices, orders, receipts and customer changes will show up here."
        />
      </div>
    </div>
  );
}
