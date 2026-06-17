import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMyShop } from "@/hooks/use-my-shop";
import { formatPrice, buildWhatsAppUrl } from "@/lib/format";
import { StatusBadge } from "./dashboard";
import { useState } from "react";
import { toast } from "sonner";
import { ChevronDown, MessageCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/orders")({
  head: () => ({ meta: [{ title: "Commandes · WA Shop" }] }),
  component: OrdersPage,
});

const STATUSES = ["pending", "confirmed", "preparing", "delivered", "cancelled"] as const;

function OrdersPage() {
  const { data: shop } = useMyShop();
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState<string | null>(null);

  const orders = useQuery({
    queryKey: ["orders", shop?.id],
    enabled: !!shop?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("shop_id", shop!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: any }) => {
      const { error } = await supabase.from("orders").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Statut mis à jour"); qc.invalidateQueries({ queryKey: ["orders"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Commandes</h1>
      <div className="space-y-2">
        {orders.data?.map((o: any) => (
          <div key={o.id} className="rounded-xl border border-border bg-card overflow-hidden">
            <button onClick={() => setExpanded(expanded === o.id ? null : o.id)} className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-secondary/50">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs text-muted-foreground">#{o.id.slice(0, 8)}</span>
                  <StatusBadge status={o.status} />
                </div>
                <div className="text-sm mt-1 truncate">{o.client_name} · {o.client_whatsapp}</div>
              </div>
              <div className="text-right">
                <div className="font-bold">{formatPrice(Number(o.total), shop?.currency)}</div>
                <div className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleDateString("fr-FR")}</div>
              </div>
              <ChevronDown className={`h-4 w-4 transition-transform ${expanded === o.id ? "rotate-180" : ""}`} />
            </button>
            {expanded === o.id && (
              <div className="border-t border-border p-4 space-y-3 bg-background/40">
                <div className="space-y-1">
                  {o.order_items?.map((it: any) => (
                    <div key={it.id} className="flex justify-between text-sm">
                      <span>{it.quantity} × {it.product_name}</span>
                      <span className="text-muted-foreground">{formatPrice(Number(it.unit_price) * it.quantity, shop?.currency)}</span>
                    </div>
                  ))}
                </div>
                {o.note && <p className="text-sm text-muted-foreground italic">Note : {o.note}</p>}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <select value={o.status} onChange={(e) => updateStatus.mutate({ id: o.id, status: e.target.value })} className="bg-input border border-border rounded-lg px-3 py-1.5 text-sm">
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <a href={buildWhatsAppUrl(o.client_whatsapp, `Bonjour ${o.client_name}, à propos de votre commande #${o.id.slice(0,8)} :`)} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground">
                    <MessageCircle className="h-4 w-4" /> Contacter
                  </a>
                </div>
              </div>
            )}
          </div>
        ))}
        {orders.data?.length === 0 && (
          <p className="text-center py-16 text-muted-foreground">Aucune commande pour l'instant.</p>
        )}
      </div>
    </div>
  );
}
