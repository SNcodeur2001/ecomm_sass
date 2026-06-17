import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/format";

async function requireSuperAdmin() {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw redirect({ to: "/auth" });
  const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", u.user.id);
  if (!roles?.some((r) => r.role === "super_admin")) throw redirect({ to: "/admin/dashboard" });
}

export const Route = createFileRoute("/_authenticated/super-admin/stats")({
  beforeLoad: requireSuperAdmin,
  head: () => ({ meta: [{ title: "Statistiques globales · Super Admin" }] }),
  component: GlobalStats,
});

function GlobalStats() {
  const stats = useQuery({
    queryKey: ["global-stats"],
    queryFn: async () => {
      const [shops, orders, products, clients] = await Promise.all([
        supabase.from("shops").select("id, is_active"),
        supabase.from("orders").select("total, status"),
        supabase.from("products").select("id"),
        supabase.from("clients").select("id"),
      ]);
      const revenue = (orders.data ?? []).filter(o => o.status !== "cancelled").reduce((a, o) => a + Number(o.total), 0);
      return {
        shops: shops.data?.length ?? 0,
        activeShops: shops.data?.filter(s => s.is_active).length ?? 0,
        orders: orders.data?.length ?? 0,
        products: products.data?.length ?? 0,
        clients: clients.data?.length ?? 0,
        revenue,
      };
    },
  });
  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Statistiques globales</h1>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Card label="Boutiques" value={`${stats.data?.activeShops ?? 0} / ${stats.data?.shops ?? 0}`} sub="actives / total" />
        <Card label="CA cumulé" value={formatPrice(stats.data?.revenue ?? 0)} />
        <Card label="Commandes" value={String(stats.data?.orders ?? 0)} />
        <Card label="Produits" value={String(stats.data?.products ?? 0)} />
        <Card label="Clients" value={String(stats.data?.clients ?? 0)} />
      </div>
    </div>
  );
}
function Card({ label, value, sub }: any) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
    </div>
  );
}
