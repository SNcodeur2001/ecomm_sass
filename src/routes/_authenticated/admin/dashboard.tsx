import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMyShop } from "@/hooks/use-my-shop";
import { formatPrice } from "@/lib/format";
import { Package, ShoppingCart, TrendingUp, Users, ExternalLink, Copy } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/dashboard")({
  head: () => ({ meta: [{ title: "Tableau de bord · WA Shop" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data: shop } = useMyShop();

  const stats = useQuery({
    queryKey: ["dashboard-stats", shop?.id],
    enabled: !!shop?.id,
    queryFn: async () => {
      const shopId = shop!.id;
      const [orders, products, clients] = await Promise.all([
        supabase.from("orders").select("id, total, status, created_at").eq("shop_id", shopId),
        supabase.from("products").select("id").eq("shop_id", shopId),
        supabase.from("clients").select("id").eq("shop_id", shopId),
      ]);
      const allOrders = orders.data ?? [];
      const revenue = allOrders.filter(o => o.status !== "cancelled").reduce((a, o) => a + Number(o.total), 0);
      return {
        revenue,
        orderCount: allOrders.length,
        pendingCount: allOrders.filter(o => o.status === "pending").length,
        productCount: products.data?.length ?? 0,
        clientCount: clients.data?.length ?? 0,
        recentOrders: allOrders.slice(0, 5),
      };
    },
  });

  const shopUrl = shop ? `${window.location.origin}/shop/${shop.slug}` : "";

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="flex items-start justify-between flex-wrap gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Bonjour 👋</h1>
          <p className="text-muted-foreground mt-1">{shop?.name}</p>
        </div>
        {shop && (
          <div className="flex items-center gap-2">
            <button onClick={() => { navigator.clipboard.writeText(shopUrl); toast.success("Lien copié"); }} className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm hover:bg-secondary">
              <Copy className="h-4 w-4" /> Copier le lien
            </button>
            <Link to="/shop/$slug" params={{ slug: shop.slug }} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
              <ExternalLink className="h-4 w-4" /> Voir ma boutique
            </Link>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat icon={TrendingUp} label="Chiffre d'affaires" value={formatPrice(stats.data?.revenue ?? 0, shop?.currency)} accent />
        <Stat icon={ShoppingCart} label="Commandes" value={String(stats.data?.orderCount ?? 0)} sub={`${stats.data?.pendingCount ?? 0} en attente`} />
        <Stat icon={Package} label="Produits" value={String(stats.data?.productCount ?? 0)} />
        <Stat icon={Users} label="Clients" value={String(stats.data?.clientCount ?? 0)} />
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-card">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <h2 className="font-semibold">Commandes récentes</h2>
          <Link to="/admin/orders" className="text-sm text-primary hover:underline">Voir tout →</Link>
        </div>
        <div className="divide-y divide-border">
          {(stats.data?.recentOrders ?? []).length === 0 && (
            <p className="p-6 text-sm text-muted-foreground text-center">Aucune commande pour l'instant.</p>
          )}
          {stats.data?.recentOrders.map((o) => (
            <div key={o.id} className="px-5 py-3 flex items-center justify-between text-sm">
              <span className="font-mono text-xs text-muted-foreground">#{o.id.slice(0, 8)}</span>
              <span className="text-muted-foreground">{new Date(o.created_at).toLocaleDateString("fr-FR")}</span>
              <StatusBadge status={o.status} />
              <span className="font-medium">{formatPrice(Number(o.total), shop?.currency)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, accent }: any) {
  return (
    <div className={`rounded-2xl border border-border p-5 ${accent ? "bg-gradient-to-br from-accent to-card" : "bg-card"}`}>
      <Icon className="h-5 w-5 text-primary mb-3" />
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-xs text-muted-foreground mt-1">{label}</div>
      {sub && <div className="text-xs text-primary mt-1">{sub}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "bg-warning/20 text-warning",
    confirmed: "bg-primary/20 text-primary",
    preparing: "bg-primary/20 text-primary",
    delivered: "bg-success/20 text-success",
    cancelled: "bg-destructive/20 text-destructive",
  };
  const labels: Record<string, string> = {
    pending: "En attente", confirmed: "Confirmée", preparing: "Préparation", delivered: "Livrée", cancelled: "Annulée",
  };
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${map[status] ?? "bg-secondary"}`}>{labels[status] ?? status}</span>;
}
