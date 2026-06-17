# WhatsApp Shop SaaS

Une plateforme e-commerce **sans commission** permettant de créer une boutique en ligne et recevoir les commandes directement via WhatsApp.

## Architecture du Projet

```
ecomm/
├── src/
│   ├── routes/                    # TanStack Router - chaque fichier = une route
│   │   ├── __root.tsx            # Layout racine + providers (React Query, Auth)
│   │   ├── index.tsx             # Page d'accueil (landing)
│   │   ├── auth.tsx              # Connexion / Inscription
│   │   ├── cart.tsx              # Panier + checkout WhatsApp
│   │   ├── shop.$slug.tsx        # Boutique publique (URL : /shop/nom-boutique)
│   │   └── _authenticated/       # Routes protégées par authentification
│   │       ├── route.tsx         # Guard: vérifie l'utilisateur connecté
│   │       ├── admin/            # Espace propriétaire de boutique
│   │       │   ├── dashboard.tsx # Stats + commandes récentes
│   │       │   ├── products.tsx  # Gestion des produits
│   │       │   ├── orders.tsx    # Gestion des commandes
│   │       │   ├── customers.tsx # Gestion des clients
│   │       │   └── settings.tsx  # Paramètres boutique
│   │       └── super-admin/      # Espace super admin
│   │           ├── shops.tsx     # Gestion de toutes les boutiques
│   │           └── stats.tsx     # Statistiques globales
│   │
│   ├── components/               # Composants réutilisables
│   │   └── admin-shell.tsx       # Layout admin avec sidebar/mobile nav
│   │
│   ├── hooks/                    # Hooks React personnalisés
│   │   ├── use-auth.ts           # Auth state + helpers
│   │   └── use-my-shop.ts        # Récupère la boutique du user connecté
│   │
│   ├── integrations/             # Services externes
│   │   └── supabase/
│   │       ├── client.ts         # Client Supabase (browser)
│   │       ├── client.server.ts  # Client Supabase (SSR)
│   │       ├── types.ts          # Types TypeScript de la DB
│   │       ├── auth-middleware.ts
│   │       └── auth-attacher.ts
│   │
│   └── lib/                      # Fonctions utilitaires
│       ├── cart-store.ts         # Store Zustand pour le panier
│       ├── format.ts             # Format prix + URL WhatsApp
│       ├── storage.ts            # Upload/URL images produits
│       └── utils.ts              # Utils Tailwind (cn)
│
├── supabase/
│   └── migrations/               # Schéma DB PostgreSQL
│       └── *.sql                 # Tables, policies RLS, triggers
│
├── public/                       # Assets statiques
└── package.json
```

## Couches Techniques

### 1. Frontend - TanStack Start
- **Router**: TanStack Router avec routage fichier (`routes/**/*.tsx`)
- **State**: React Query pour le serveur, Zustand pour le panier
- **UI**: React 19 + Tailwind CSS + composants Radix UI
- **Build**: Vite + `@lovable.dev/vite-tanstack-config`

### 2. Backend - Supabase (Backend-as-a-Service)
- **Base de données**: PostgreSQL
- **Auth**: Email/password via Supabase Auth
- **Stockage**: Supabase Storage pour les images produits
- **Sécurité**: Row Level Security (RLS) sur chaque table

### 3. Checkout - WhatsApp
- Le client passe commande → les infos sont enregistrées en DB
- Redirection vers WhatsApp avec message pré-rempli
- Le vendeur reçoit la commande directement sur WhatsApp

## Modèle de Données (Base de Données)

### Tables principales

| Table | Description |
|-------|-------------|
| `shops` | Boutiques (propriétés, slug unique, owner_id) |
| `products` | Produits (nom, prix, stock, image_url, shop_id) |
| `categories` | Catégories produits |
| `clients` | Clients (nom, WhatsApp, email) |
| `orders` | Commandes (statut, total, client info) |
| `order_items` | Lignes de commande (produit, quantité, prix) |
| `user_roles` | Rôles utilisateurs (shop_admin, super_admin) |

### Statuts de commande
- `pending` → En attente
- `confirmed` → Confirmée
- `preparing` → En préparation
- `delivered` → Livrée
- `cancelled` → Annulée

## Installation & Configuration

### Prérequis
- Node.js 18+ (ou Bun)
- Compte Supabase

### Étapes

1. **Cloner le projet**
```bash
git clone <repo>
cd ecomm
```

2. **Installer les dépendances**
```bash
npm install
# ou
bun install
```

3. **Configurer Supabase**
```bash
# Connectez-vous à Supabase
npx supabase login

# Initialisez le projet (si besoin)
npx supabase init

# Appliquez les migrations
npx supabase db push
```

4. **Variables d'environnement** (`.env`)
```env
SUPABASE_URL="https://votre-projet.supabase.co"
SUPABASE_PUBLISHABLE_KEY="eyJ..."  # clé anon/public
VITE_SUPABASE_URL="https://votre-projet.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="eyJ..."
```

5. **Lancer le développement**
```bash
npm run dev
# ou
bun dev
```

## Scripts NPM

| Script | Description |
|--------|-------------|
| `npm run dev` | Démarre le serveur de dev (Vite) |
| `npm run build` | Build de production |
| `npm run lint` | ESLint + Prettier |
| `npm run format` | Formate le code avec Prettier |

## Utilisation

### Pour les Vendeurs
1. Créer un compte via `/auth?mode=register`
2. Accéder au dashboard `/admin/dashboard`
3. Ajouter des produits dans `/admin/products`
4. Partager l'URL: `https://domain/shop/votre-boutique`

### Pour les Clients
1. Accéder à `https://domain/shop/nom-boutique`
2. Parcourir les produits
3. Ajouter au panier
4. Commander via WhatsApp (formulaire + redirection)

## Structure des Routes

```
/                    → Landing page
/auth                → Connexion / Inscription
/shop/:slug          → Boutique publique
/cart              → Panier
│
/admin/dashboard    → Tableau de bord (auth requis)
/admin/products    → Gestion produits
/admin/orders      → Gestion commandes
/admin/customers   → Gestion clients
/admin/settings    → Paramètres boutique
│
/super-admin/*      → Espace super admin (auth requis)
```

## Fonctionnalités Clés

- ✅ Authentification email/password
- ✅ Création automatique de boutique à l'inscription
- ✅ Gestion produits (CRUD + upload images)
- ✅ Gestion commandes avec statuts
- ✅ Panier persistant (localStorage)
- ✅ Checkout WhatsApp intégré
- ✅ Interface admin responsive
- ✅ PWA installable
- ✅ Multi-boutiques avec isolation des données

## Déploiement

Le projet est configuré pour être déployé sur **Lovable Cloud** via `@lovable.dev/vite-tanstack-config`. Pour un autre provider (Vercel, Netlify), adapter la configuration Vite.
# ecomm_sass
