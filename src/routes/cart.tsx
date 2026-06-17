import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart-store";
import { formatPrice, buildWhatsAppUrl } from "@/lib/format";
import { getProductImageUrl } from "@/lib/storage";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2, Minus, Plus, MessageCircle, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [{ title: "Panier · WA Shop" }] }),
  component: CartPage,
});

function CartPage() {
  const cart = useCart();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const shop = useQuery({
    queryKey: ["cart-shop", cart.shopId],
    enabled: !!cart.shopId,
    queryFn: async () => {
      const { data } = await supabase.from("shops").select("*").eq("id", cart.shopId!).maybeSingle();
      return data;
    },
  });

  async function checkout(e: React.FormEvent) {
    e.preventDefault();
    if (!shop.data || cart.items.length === 0) return;
    setSubmitting(true);
    try {
      // Upsert client
      const { data: client } = await supabase.from("clients").upsert(
        { shop_id: shop.data.id, name, whatsapp_number: whatsapp },
        { onConflict: "shop_id,whatsapp_number" }
      ).select().single();

      // Create order
      const total = cart.total();
      const { data: order, error: orderErr } = await supabase.from("orders").insert({
        shop_id: shop.data.id,
        client_id: client?.id ?? null,
        client_name: name,
        client_whatsapp: whatsapp,
        total,
        note: note || null,
      }).select().single();
      if (orderErr) throw orderErr;

      const { error: itemsErr } = await supabase.from("order_items").insert(
        cart.items.map((i) => ({
          order_id: order.id,
          shop_id: shop.data!.id,
          product_id: i.product_id,
          product_name: i.name,
          unit_price: i.price,
          quantity: i.quantity,
        }))
      );
      if (itemsErr) throw itemsErr;

      // Build WhatsApp message
      const lines = [
        `*Nouvelle commande #${order.id.slice(0, 8)}*`,
        `Boutique : ${shop.data.name}`,
        `Client : ${name}`,
        ``,
        ...cart.items.map((i) => `• ${i.quantity} × ${i.name} — ${formatPrice(i.price * i.quantity, shop.data!.currency)}`),
        ``,
        `*Total : ${formatPrice(total, shop.data.currency)}*`,
        note ? `\nNote : ${note}` : "",
      ].filter(Boolean).join("\n");

      const waUrl = buildWhatsAppUrl(shop.data.whatsapp_number ?? "", lines);
      cart.clear();
      toast.success("Commande envoyée ! Finalisation sur WhatsApp.");
      window.location.href = waUrl;
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (cart.items.length === 0) {
    return (
      <div className="min-h-screen grid place-items-center px-4 text-center">
        <div>
          <h1 className="text-2xl font-bold mb-2">Votre panier est vide</h1>
          <p className="text-muted-foreground mb-6">Ajoutez des produits depuis une boutique.</p>
          <button onClick={() => navigate({ to: "/" })} className="rounded-lg bg-primary px-4 py-2 text-primary-foreground">Retour</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="mx-auto max-w-2xl px-4 py-4 flex items-center gap-3">
          {shop.data && (
            <Link to="/shop/$slug" params={{ slug: shop.data.slug }} className="p-2 hover:bg-secondary rounded-lg">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          )}
          <h1 className="font-display font-bold text-lg">Panier</h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6 space-y-6">
        <div className="rounded-2xl border border-border bg-card divide-y divide-border">
          {cart.items.map((i) => (
            <div key={i.product_id} className="p-3 flex items-center gap-3">
              {i.image_path ? (
                <img src={getProductImageUrl(i.image_path)!} alt="" className="h-14 w-14 rounded-lg object-cover" />
              ) : <div className="h-14 w-14 rounded-lg bg-secondary" />}
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm truncate">{i.name}</div>
                <div className="text-xs text-muted-foreground">{formatPrice(i.price, shop.data?.currency)}</div>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => cart.setQty(i.product_id, i.quantity - 1)} className="p-1.5 rounded border border-border"><Minus className="h-3 w-3" /></button>
                <span className="w-7 text-center text-sm">{i.quantity}</span>
                <button onClick={() => cart.setQty(i.product_id, i.quantity + 1)} className="p-1.5 rounded border border-border"><Plus className="h-3 w-3" /></button>
                <button onClick={() => cart.remove(i.product_id)} className="ml-1 p-1.5 rounded hover:bg-destructive/20 hover:text-destructive"><Trash2 className="h-3 w-3" /></button>
              </div>
            </div>
          ))}
          <div className="p-4 flex justify-between font-bold">
            <span>Total</span>
            <span>{formatPrice(cart.total(), shop.data?.currency)}</span>
          </div>
        </div>

        <form onSubmit={checkout} className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <h2 className="font-semibold">Vos informations</h2>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Votre nom" className="input" />
          <input required value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="Votre WhatsApp (+221...)" className="input" />
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Note (optionnel)" className="input" />
          <button disabled={submitting} className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary py-3 font-medium text-primary-foreground glow hover:opacity-90 disabled:opacity-50">
            <MessageCircle className="h-4 w-4" />
            {submitting ? "Envoi..." : "Commander via WhatsApp"}
          </button>
        </form>
      </main>
      <style>{`.input{width:100%;background:var(--color-input);border:1px solid var(--color-border);border-radius:.5rem;padding:.625rem .75rem;color:var(--color-foreground);font-size:.875rem;outline:none}.input:focus{border-color:var(--color-primary)}`}</style>
    </div>
  );
}
