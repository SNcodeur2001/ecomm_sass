import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { MessageCircle, Loader2 } from "lucide-react";

const searchSchema = z.object({ mode: z.enum(["login", "register"]).optional() });

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "Connexion · WA Shop" }] }),
  component: AuthPage,
});

function AuthPage() {
  const { mode = "login" } = Route.useSearch();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(mode === "register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shopName, setShopName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => { setIsRegister(mode === "register"); }, [mode]);

  // Redirect if already logged in
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: "/admin/dashboard", replace: true });
    });
  }, [navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (isRegister) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { shop_name: shopName || "Ma Boutique", whatsapp_number: whatsapp },
          },
        });
        if (error) throw error;
        toast.success("Compte créé ! Connectez-vous.");
        setIsRegister(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Connecté");
        navigate({ to: "/admin/dashboard", replace: true });
      }
    } catch (err: any) {
      toast.error(err.message ?? "Erreur");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background grid place-items-center px-4">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-8">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-accent grid place-items-center">
            <MessageCircle className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-display font-bold text-xl">WA Shop</span>
        </Link>
        <div className="rounded-2xl border border-border bg-card p-8 shadow-2xl">
          <h1 className="text-2xl font-bold mb-1">{isRegister ? "Créer un compte" : "Se connecter"}</h1>
          <p className="text-sm text-muted-foreground mb-6">
            {isRegister ? "Et lancez votre boutique en 2 minutes." : "Bon retour parmi nous."}
          </p>
          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <>
                <Field label="Nom de la boutique">
                  <input required value={shopName} onChange={(e) => setShopName(e.target.value)} className="input" placeholder="Ma Super Boutique" />
                </Field>
                <Field label="Numéro WhatsApp (format international)">
                  <input required value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="input" placeholder="+221 77 000 00 00" />
                </Field>
              </>
            )}
            <Field label="Email">
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="vous@exemple.com" />
            </Field>
            <Field label="Mot de passe">
              <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="input" placeholder="••••••••" />
            </Field>
            <button disabled={loading} className="w-full rounded-lg bg-primary px-4 py-3 font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {isRegister ? "Créer mon compte" : "Se connecter"}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {isRegister ? "Déjà inscrit ?" : "Pas encore de compte ?"}{" "}
            <button onClick={() => setIsRegister((v) => !v)} className="text-primary hover:underline">
              {isRegister ? "Se connecter" : "Créer un compte"}
            </button>
          </p>
        </div>
      </div>
      <style>{`.input{width:100%;background:var(--color-input);border:1px solid var(--color-border);border-radius:0.5rem;padding:0.625rem 0.75rem;color:var(--color-foreground);font-size:0.875rem;outline:none;transition:border-color .15s}.input:focus{border-color:var(--color-primary);box-shadow:0 0 0 3px oklch(0.78 0.18 155 / 0.15)}`}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted-foreground mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}
