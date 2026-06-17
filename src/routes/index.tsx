import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, MessageCircle, ShoppingBag, Zap, BarChart3, Shield } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WhatsApp Shop — Vendez sur WhatsApp en 2 minutes" },
      { name: "description", content: "Créez votre boutique, recevez vos commandes directement via WhatsApp. Sans commission, sans technique." },
      { property: "og:title", content: "WhatsApp Shop SaaS" },
      { property: "og:description", content: "Le SaaS pour les commerçants WhatsApp." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border/50 backdrop-blur-xl bg-background/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link to="/" className="flex items-center gap-2 font-display font-bold text-lg">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-accent grid place-items-center">
              <MessageCircle className="h-4 w-4 text-primary-foreground" />
            </div>
            <span>WA Shop</span>
          </Link>
          <nav className="flex items-center gap-3">
            <Link to="/auth" className="text-sm text-muted-foreground hover:text-foreground">Se connecter</Link>
            <Link to="/auth" search={{ mode: "register" }} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 glow">
              Commencer
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 -z-10 opacity-40" style={{ backgroundImage: "radial-gradient(circle at 30% 20%, oklch(0.78 0.18 155 / 0.25), transparent 50%), radial-gradient(circle at 80% 60%, oklch(0.68 0.16 175 / 0.18), transparent 50%)" }} />
          <div className="mx-auto max-w-6xl px-4 py-24 md:py-32 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground mb-8">
              <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              Nouveau · SaaS prêt à vendre
            </div>
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight">
              Votre boutique <span className="gradient-text">WhatsApp</span><br />en 2 minutes.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
              Créez votre vitrine, partagez le lien, recevez les commandes directement sur WhatsApp.
              Zéro commission, zéro technique.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <Link to="/auth" search={{ mode: "register" }} className="group inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-medium text-primary-foreground glow hover:opacity-90">
                Créer ma boutique <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <a href="#features" className="rounded-lg border border-border bg-card px-6 py-3 font-medium hover:bg-secondary">
                Voir comment ça marche
              </a>
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-4 py-20">
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: ShoppingBag, title: "Catalogue simple", desc: "Ajoutez vos produits avec photo, prix, stock. Mobile-first." },
              { icon: MessageCircle, title: "Commande WhatsApp", desc: "Le client commande, vous recevez un message WhatsApp avec tous les détails." },
              { icon: BarChart3, title: "Dashboard clair", desc: "Suivez votre CA, vos commandes, vos produits populaires en temps réel." },
              { icon: Zap, title: "Ultra rapide", desc: "Une boutique qui charge en moins d'une seconde sur mobile." },
              { icon: Shield, title: "Données isolées", desc: "Multi-boutiques sécurisé. Vos données sont strictement protégées." },
              { icon: ShoppingBag, title: "PWA installable", desc: "Vos clients installent votre boutique sur leur écran d'accueil." },
            ].map((f, i) => (
              <div key={i} className="rounded-2xl border border-border bg-card p-6 hover:border-primary/40 transition-colors">
                <div className="h-10 w-10 rounded-lg bg-accent grid place-items-center mb-4">
                  <f.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-4 py-20 text-center">
          <h2 className="text-4xl font-bold">Prêt à vendre ?</h2>
          <p className="mt-3 text-muted-foreground">Créez votre compte gratuitement. Aucune carte requise.</p>
          <Link to="/auth" search={{ mode: "register" }} className="mt-8 inline-flex rounded-lg bg-primary px-6 py-3 font-medium text-primary-foreground glow hover:opacity-90">
            Démarrer maintenant
          </Link>
        </section>
      </main>

      <footer className="border-t border-border/50 py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} WhatsApp Shop SaaS · Propulsé par Lovable
      </footer>
    </div>
  );
}
