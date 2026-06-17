import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMyShop } from "@/hooks/use-my-shop";
import { useState } from "react";
import { toast } from "sonner";
import { formatPrice } from "@/lib/format";
import { uploadProductImage, getProductImageUrl } from "@/lib/storage";
import { Plus, Pencil, Trash2, X, Upload } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/products")({
  head: () => ({ meta: [{ title: "Produits · WA Shop" }] }),
  component: ProductsPage,
});

type Product = {
  id: string; shop_id: string; category_id: string | null; name: string;
  description: string | null; price: number; stock: number; image_url: string | null; is_active: boolean;
};

function ProductsPage() {
  const { data: shop } = useMyShop();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Product | null>(null);
  const [open, setOpen] = useState(false);

  const products = useQuery({
    queryKey: ["products", shop?.id],
    enabled: !!shop?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").eq("shop_id", shop!.id).order("created_at", { ascending: false });
      if (error) throw error;
      return data as Product[];
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Produit supprimé"); qc.invalidateQueries({ queryKey: ["products"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Produits</h1>
        <button onClick={() => { setEditing(null); setOpen(true); }} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
          <Plus className="h-4 w-4" /> Nouveau produit
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.data?.map((p) => (
          <div key={p.id} className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="aspect-square bg-secondary relative">
              {p.image_url ? (
                <img src={getProductImageUrl(p.image_url) ?? ""} alt={p.name} className="w-full h-full object-cover" loading="lazy" />
              ) : (
                <div className="w-full h-full grid place-items-center text-muted-foreground text-xs">Sans image</div>
              )}
              {!p.is_active && <div className="absolute top-2 left-2 rounded-full bg-background/80 px-2 py-0.5 text-xs">Inactif</div>}
            </div>
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold truncate">{p.name}</h3>
                <span className="text-primary font-bold whitespace-nowrap">{formatPrice(Number(p.price), shop?.currency)}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">Stock : {p.stock}</p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => { setEditing(p); setOpen(true); }} className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-border py-1.5 text-xs hover:bg-secondary">
                  <Pencil className="h-3 w-3" /> Modifier
                </button>
                <button onClick={() => { if (confirm("Supprimer ce produit ?")) del.mutate(p.id); }} className="rounded-lg border border-border p-1.5 hover:bg-destructive/20 hover:text-destructive">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        ))}
        {products.data && products.data.length === 0 && (
          <div className="col-span-full text-center py-16 text-muted-foreground">
            <p>Aucun produit. Créez-en un pour commencer.</p>
          </div>
        )}
      </div>

      {open && shop && <ProductModal shopId={shop.id} product={editing} onClose={() => setOpen(false)} />}
    </div>
  );
}

function ProductModal({ shopId, product, onClose }: { shopId: string; product: Product | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: product?.name ?? "",
    description: product?.description ?? "",
    price: product?.price ?? 0,
    stock: product?.stock ?? 0,
    is_active: product?.is_active ?? true,
    image_url: product?.image_url ?? null as string | null,
  });
  const [uploading, setUploading] = useState(false);

  const save = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Non authentifié");
      const payload = { ...form, shop_id: shopId };
      if (product) {
        const { error } = await supabase.from("products").update(payload).eq("id", product.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("products").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { toast.success("Enregistré"); qc.invalidateQueries({ queryKey: ["products"] }); onClose(); },
    onError: (e: any) => toast.error(e.message),
  });

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      const path = await uploadProductImage(file, u.user!.id);
      setForm((f) => ({ ...f, image_url: path }));
    } catch (err: any) { toast.error(err.message); } finally { setUploading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur grid place-items-center p-4 overflow-y-auto" onClick={onClose}>
      <div className="bg-card border border-border rounded-2xl max-w-lg w-full p-6 my-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">{product ? "Modifier le produit" : "Nouveau produit"}</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-secondary"><X className="h-4 w-4" /></button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-3">
          <label className="block">
            <span className="text-xs font-medium text-muted-foreground mb-1 block">Image</span>
            <div className="flex items-center gap-3">
              {form.image_url && <img src={getProductImageUrl(form.image_url)!} alt="" className="h-16 w-16 rounded-lg object-cover" />}
              <label className="cursor-pointer inline-flex items-center gap-2 rounded-lg border border-border bg-input px-3 py-2 text-sm hover:bg-secondary">
                <Upload className="h-4 w-4" /> {uploading ? "Upload..." : "Choisir une image"}
                <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
              </label>
            </div>
          </label>
          <Input label="Nom" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
          <label className="block">
            <span className="text-xs font-medium text-muted-foreground mb-1 block">Description</span>
            <textarea value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Prix" type="number" value={String(form.price)} onChange={(v) => setForm({ ...form, price: Number(v) })} required />
            <Input label="Stock" type="number" value={String(form.stock)} onChange={(v) => setForm({ ...form, stock: Number(v) })} required />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="rounded" />
            Produit actif (visible dans la boutique)
          </label>
          <button disabled={save.isPending} className="w-full rounded-lg bg-primary py-2.5 font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50">
            {save.isPending ? "Enregistrement..." : "Enregistrer"}
          </button>
        </form>
      </div>
    </div>
  );
}

function Input({ label, value, onChange, type = "text", required }: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted-foreground mb-1 block">{label}</span>
      <input type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)} className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary" />
    </label>
  );
}
