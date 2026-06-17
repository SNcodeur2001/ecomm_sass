import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Crown } from "lucide-react";

async function requireSuperAdmin() {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw redirect({ to: "/auth" });
  const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", u.user.id);
  if (!roles?.some((r) => r.role === "super_admin")) throw redirect({ to: "/admin/dashboard" });
}

export const Route = createFileRoute("/_authenticated/super-admin/shops")({
  beforeLoad: requireSuperAdmin,
  head: () => ({ meta: [{ title: "Toutes les boutiques · Super Admin" }] }),
  component: ShopsAdmin,
});

function ShopsAdmin() {
  const qc = useQueryClient();
  const shops = useQuery({
    queryKey: ["all-shops"],
    queryFn: async () => {
      const { data, error } = await supabase.from("shops").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const toggle = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("shops").update({ is_active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("OK"); qc.invalidateQueries({ queryKey: ["all-shops"] }); },
  });
  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 flex items-center gap-2"><Crown className="h-6 w-6 text-primary" /> Toutes les boutiques</h1>
      <div className="rounded-2xl border border-border bg-card divide-y divide-border">
        {shops.data?.map((s) => (
          <div key={s.id} className="p-4 flex items-center justify-between">
            <div>
              <div className="font-medium">{s.name}</div>
              <div className="text-xs text-muted-foreground">/{s.slug} · {s.whatsapp_number ?? "—"}</div>
            </div>
            <button onClick={() => toggle.mutate({ id: s.id, is_active: !s.is_active })} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${s.is_active ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"}`}>
              {s.is_active ? "Active" : "Suspendue"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
