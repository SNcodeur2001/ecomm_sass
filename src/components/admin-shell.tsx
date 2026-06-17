import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, Package, ShoppingCart, Users, Settings, LogOut, MessageCircle, Crown } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export function AdminShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
      setIsSuperAdmin(!!roles?.some((r) => r.role === "super_admin"));
    });
  }, []);

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    toast.success("Déconnecté");
    navigate({ to: "/auth", replace: true });
  }

  const links = [
    { to: "/admin/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
    { to: "/admin/products", label: "Produits", icon: Package },
    { to: "/admin/orders", label: "Commandes", icon: ShoppingCart },
    { to: "/admin/customers", label: "Clients", icon: Users },
    { to: "/admin/settings", label: "Paramètres", icon: Settings },
  ] as const;

  return (
    <div className="min-h-screen bg-background flex">
      <aside className="hidden md:flex w-64 flex-col border-r border-border bg-sidebar">
        <Link to="/" className="flex items-center gap-2 px-6 py-5 border-b border-border">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-accent grid place-items-center">
            <MessageCircle className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-display font-bold">WA Shop</span>
        </Link>
        <nav className="flex-1 p-3 space-y-1">
          {links.map((l) => {
            const active = pathname.startsWith(l.to);
            return (
              <Link key={l.to} to={l.to} className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${active ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>
                <l.icon className="h-4 w-4" /> {l.label}
              </Link>
            );
          })}
          {isSuperAdmin && (
            <>
              <div className="pt-4 pb-1 px-3 text-xs uppercase tracking-wider text-muted-foreground">Super Admin</div>
              <Link to="/super-admin/shops" className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${pathname.startsWith("/super-admin/shops") ? "bg-accent" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>
                <Crown className="h-4 w-4" /> Boutiques
              </Link>
              <Link to="/super-admin/stats" className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${pathname.startsWith("/super-admin/stats") ? "bg-accent" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>
                <LayoutDashboard className="h-4 w-4" /> Statistiques
              </Link>
            </>
          )}
        </nav>
        <button onClick={signOut} className="m-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground">
          <LogOut className="h-4 w-4" /> Se déconnecter
        </button>
      </aside>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border bg-sidebar/95 backdrop-blur flex">
        {links.slice(0, 5).map((l) => {
          const active = pathname.startsWith(l.to);
          return (
            <Link key={l.to} to={l.to} className={`flex-1 flex flex-col items-center gap-1 py-2.5 text-[10px] ${active ? "text-primary" : "text-muted-foreground"}`}>
              <l.icon className="h-5 w-5" />
              <span>{l.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>

      <main className="flex-1 min-w-0 pb-20 md:pb-0">{children}</main>
    </div>
  );
}
