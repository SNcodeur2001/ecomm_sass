import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMyShop } from "@/hooks/use-my-shop";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  head: () => ({ meta: [{ title: "Paramètres · WA Shop" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { data: shop } = useMyShop();
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: "", description: "", whatsapp_number: "", currency: "XOF", is_active: true });

  useEffect(() => {
    if (shop) setForm({
      name: shop.name, description: shop.description ?? "", whatsapp_number: shop.whatsapp_number ?? "",
      currency: shop.currency, is_active: shop.is_active,
    });
  }, [shop]);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("shops").update(form).eq("id", shop!.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Paramètres enregistrés"); qc.invalidateQueries({ queryKey: ["my-shop"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  if (!shop) return null;
  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Paramètres de la boutique</h1>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <Field label="Nom de la boutique"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></Field>
        <Field label="Description"><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="input" /></Field>
        <Field label="Numéro WhatsApp (format international avec +)">
          <input required value={form.whatsapp_number} onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })} className="input" placeholder="+221 77 000 00 00" />
        </Field>
        <Field label="Devise">
          <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="input">
            {["XOF","XAF","EUR","USD","MAD","NGN","GHS","KES"].map(c => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Slug (URL publique)">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>/shop/</span><code className="bg-input px-2 py-1 rounded">{shop.slug}</code>
          </div>
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
          Boutique active (visible publiquement)
        </label>
        <button disabled={save.isPending} className="w-full rounded-lg bg-primary py-2.5 font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50">
          {save.isPending ? "Enregistrement..." : "Enregistrer"}
        </button>
      </form>
      <style>{`.input{width:100%;background:var(--color-input);border:1px solid var(--color-border);border-radius:.5rem;padding:.5rem .75rem;color:var(--color-foreground);font-size:.875rem;outline:none}.input:focus{border-color:var(--color-primary)}`}</style>
    </div>
  );
}

function Field({ label, children }: any) {
  return <label className="block"><span className="text-xs font-medium text-muted-foreground mb-1 block">{label}</span>{children}</label>;
}
