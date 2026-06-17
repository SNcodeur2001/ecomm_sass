import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice, buildWhatsAppUrl } from "@/lib/format";
import { getProductImageUrl } from "@/lib/storage";
import { useCart } from "@/lib/cart-store";
import { ShoppingCart, MessageCircle, Plus } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/shop/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug} · Boutique WhatsApp` },
      { name: "description", content: `Boutique en ligne ${params.slug}, commande via WhatsApp.` },
      { property: "og:title", content: params.slug },
    ],
  }),
  component: PublicShop,
});

function PublicShop() {
  const { slug } = Route.useParams();
  const cart = useCart();

  const shop = useQuery({
    queryKey: ["public-shop", slug],
    queryFn: async () => {
      const { data, error } = await supabase.from("shops").select("*").eq("slug", slug).eq("is_active", true).maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("Boutique introuvable ou désactivée");
      return data;
    },
  });

  const products = useQuery({
    queryKey: ["public-products", shop.data?.id],
    enabled: !!shop.data?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").eq("shop_id", shop.data!.id).eq("is_active", true).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  if (shop.isLoading) return <div className="min-h-screen grid place-items-center text-muted-foreground">Chargement...</div>;
  if (shop.error) return <div className="min-h-screen grid place-items-center text-center px-4"><div><h1 className="text-2xl font-bold mb-2">Boutique introuvable</h1><p className="text-muted-foreground">{(shop.error as Error).message}</p></div></div>;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display font-bold text-lg truncate">{shop.data!.name}</h1>
            {shop.data!.description && <p className="text-xs text-muted-foreground truncate">{shop.data!.description}</p>}
          </div>
          <Link to="/cart" className="relative inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground">
            <ShoppingCart className="h-4 w-4" />
            <span>Panier</span>
            {cart.count() > 0 && <span className="bg-background text-foreground rounded-full text-xs h-5 min-w-5 px-1 grid place-items-center">{cart.count()}</span>}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.data?.map((p) => (
            <div key={p.id} className="rounded-2xl border border-border bg-card overflow-hidden group">
              <div className="aspect-square bg-secondary relative">
                {p.image_url ? (
                  <img src={getProductImageUrl(p.image_url)!} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" loading="lazy" />
                ) : <div className="w-full h-full grid place-items-center text-xs text-muted-foreground">Photo</div>}
              </div>
              <div className="p-3">
                <h3 className="font-medium text-sm truncate">{p.name}</h3>
                {p.description && <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{p.description}</p>}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="font-bold text-primary">{formatPrice(Number(p.price), shop.data!.currency)}</span>
                  <button
                    onClick={() => { cart.add({ product_id: p.id, shop_id: shop.data!.id, name: p.name, price: Number(p.price), image_path: p.image_url }); toast.success("Ajouté au panier"); }}
                    disabled={p.stock === 0}
                    className="rounded-lg bg-primary p-1.5 text-primary-foreground hover:opacity-90 disabled:opacity-30"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                {p.stock === 0 && <p className="text-xs text-destructive mt-1">Rupture</p>}
              </div>
            </div>
          ))}
        </div>
        {products.data?.length === 0 && <p className="text-center py-16 text-muted-foreground">Aucun produit pour l'instant.</p>}
      </main>

      {cart.count() > 0 && (
        <div className="fixed bottom-4 inset-x-4 z-40 md:left-auto md:right-6 md:bottom-6 md:max-w-sm">
          <Link to="/cart" className="flex items-center justify-between rounded-xl bg-primary px-4 py-3 text-primary-foreground shadow-2xl glow">
            <span className="flex items-center gap-2"><MessageCircle className="h-4 w-4" /> Commander via WhatsApp</span>
            <span className="font-bold">{formatPrice(cart.total(), shop.data!.currency)}</span>
          </Link>
        </div>
      )}
    </div>
  );
}
