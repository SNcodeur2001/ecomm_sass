import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMyShop } from "@/hooks/use-my-shop";
import { buildWhatsAppUrl } from "@/lib/format";
import { MessageCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/customers")({
  head: () => ({ meta: [{ title: "Clients · WA Shop" }] }),
  component: CustomersPage,
});

function CustomersPage() {
  const { data: shop } = useMyShop();
  const clients = useQuery({
    queryKey: ["clients", shop?.id],
    enabled: !!shop?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clients")
        .select("*, orders:orders(id, total, created_at)")
        .eq("shop_id", shop!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Clients</h1>
      <div className="rounded-2xl border border-border bg-card divide-y divide-border">
        {clients.data?.map((c: any) => (
          <div key={c.id} className="p-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-medium">{c.name}</div>
              <div className="text-xs text-muted-foreground">{c.whatsapp_number} · {c.orders?.length ?? 0} commande(s)</div>
            </div>
            <a href={buildWhatsAppUrl(c.whatsapp_number, `Bonjour ${c.name},`)} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground">
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </a>
          </div>
        ))}
        {clients.data?.length === 0 && <p className="p-8 text-center text-muted-foreground">Aucun client pour l'instant.</p>}
      </div>
    </div>
  );
}
