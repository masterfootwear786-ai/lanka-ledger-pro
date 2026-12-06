import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Boxes,
  ClipboardList,
  CreditCard,
  FileText,
  PackageX,
  Receipt,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useUserPermissions, type ModuleName } from "@/hooks/useUserPermissions";

export default function Sales() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { canView } = useUserPermissions();

  const quickActions = [
    {
      title: "Create Invoice",
      description: "Generate new sales invoice",
      icon: FileText,
      gradient: "bg-gradient-primary",
      shadowColor: "shadow-[0_10px_40px_-10px_hsl(239_84%_67%/0.5)]",
      path: "/sales/invoices",
      module: "sales" as ModuleName,
      subModule: "invoices",
    },
    {
      title: "Create Order",
      description: "Start a new sales order",
      icon: ClipboardList,
      gradient: "bg-gradient-success",
      shadowColor: "shadow-[0_10px_40px_-10px_hsl(160_84%_39%/0.5)]",
      path: "/sales/orders",
      module: "sales" as ModuleName,
      subModule: "orders",
    },
    {
      title: "Add Receipt",
      description: "Record customer payment",
      icon: Receipt,
      gradient: "bg-gradient-secondary",
      shadowColor: "shadow-[0_10px_40px_-10px_hsl(199_89%_48%/0.5)]",
      path: "/sales/receipts",
      module: "sales" as ModuleName,
      subModule: "receipts",
    },
    {
      title: "Return Note",
      description: "Process customer returns",
      icon: PackageX,
      gradient: "bg-gradient-warning",
      shadowColor: "shadow-[0_10px_40px_-10px_hsl(38_92%_50%/0.5)]",
      path: "/sales/return-notes",
      module: "sales" as ModuleName,
      subModule: "return_notes",
    },
    {
      title: "Add Customer",
      description: "Register new customer",
      icon: Users,
      gradient: "bg-gradient-danger",
      shadowColor: "shadow-[0_10px_40px_-10px_hsl(0_84%_60%/0.5)]",
      path: "/sales/customers",
      module: "customers" as ModuleName,
      subModule: "customers",
    },
    {
      title: "Check Stock",
      description: "See available stock by Art No and size",
      icon: Boxes,
      gradient: "bg-gradient-dark",
      shadowColor: "shadow-[0_10px_40px_-10px_hsl(222_47%_11%/0.5)]",
      path: "/sales/stock",
      module: "sales" as ModuleName,
      subModule: undefined,
    },
  ].filter((action) => canView(action.module, action.subModule));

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
    <div className="container mx-auto p-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">{t("app.sales")}</h1>
        <p className="text-muted-foreground mt-2">
          Manage your sales operations and customer relationships
        </p>
      </div>

      {quickActions.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-display font-semibold text-foreground/80">Quick Actions</h2>

          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {quickActions.map((action, index) => {
              const Icon = action.icon;
              return (
                <Card
                  key={action.title}
                  className={`group relative overflow-hidden border-0 ${action.gradient} text-primary-foreground ${action.shadowColor} hover:shadow-xl transition-all duration-500 cursor-pointer hover:scale-[1.02] hover:-translate-y-1 animate-fade-in`}
                  style={{ animationDelay: `${index * 100}ms` }}
                  onClick={() => navigate(action.path)}
                >
                  {/* Decorative circles */}
                  <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -translate-y-12 translate-x-12 group-hover:scale-150 transition-transform duration-500" />
                  <div className="absolute bottom-0 left-0 w-20 h-20 bg-white/5 rounded-full translate-y-10 -translate-x-10 group-hover:scale-150 transition-transform duration-500" />

                  {/* Shimmer effect on hover */}
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                  </div>

                  <CardContent className="p-5 flex flex-col items-center justify-center text-center min-h-[160px] relative z-10">
                    <div className="p-3 bg-white/20 rounded-xl mb-3 group-hover:bg-white/30 group-hover:scale-110 transition-all duration-300">
                      <Icon className="h-7 w-7" />
                    </div>
                    <h3 className="font-display font-semibold text-base mb-1">{action.title}</h3>
                    <p className="text-xs text-white/70 mb-2">{action.description}</p>
                    <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 translate-x-0 group-hover:translate-x-1 transition-all duration-300" />
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {salesModules.map((module) => (
          <Card
            key={module.path}
            className="hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => navigate(module.path)}
          >
            <CardHeader>
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-lg bg-muted ${module.color}`}>
                  <module.icon className="h-6 w-6" />
                </div>
                <div>
                  <CardTitle className="text-lg">{module.title}</CardTitle>
                </div>
              </div>
              <CardDescription>{module.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" variant="outline">
                Open {module.title}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
