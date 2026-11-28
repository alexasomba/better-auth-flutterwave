# Better Auth Flutterwave

[English](README.md) · [Español](README.es-ES.md) · [Français](README.fr-FR.md)

Intégrez Flutterwave Standard Checkout, les abonnements, la facturation des organisations et les webhooks vérifiés à Better Auth.

## Installation

```bash
npm install better-auth better-auth-flutterwave
```

Nécessite Node.js 22 ou ultérieur et Better Auth `>=1.4.22 <2`. Testé avec Better Auth 1.4.22, 1.5.6,
1.6.35, 1.7.7 et 1.7.28.

## Configuration

Ajoutez le plugin serveur à votre instance Better Auth. Conservez ces identifiants dans
l'environnement serveur et renseignez le hash secret du webhook dans `FLUTTERWAVE_SECRET_HASH`.

```ts
import { flutterwave } from "better-auth-flutterwave";

const payments = flutterwave({
  publicKey: process.env.FLUTTERWAVE_PUBLIC_KEY!,
  secretKey: process.env.FLUTTERWAVE_SECRET_KEY!,
  secretHash: process.env.FLUTTERWAVE_SECRET_HASH!,
});
```

Ajoutez `payments` au tableau `plugins` du serveur. Générez le schéma avec la CLI de la version
installée de Better Auth, puis appliquez-le via le processus de migration de votre base de données.
[Guide de la CLI Better Auth](https://better-auth.com/docs/concepts/cli)

```ts
import { createAuthClient } from "better-auth/client";
import { flutterwaveClient } from "better-auth-flutterwave/client";

export const authClient = createAuthClient({ plugins: [flutterwaveClient()] });
```

## Paiement

Un utilisateur connecté peut saisir un montant et une devise ou sélectionner un forfait ou produit
configuré. Pour les achats à prix fixe, définissez les forfaits et produits côté serveur. Le serveur
détermine l'adresse de facturation et utilise le prix et la devise du catalogue.

```ts
const checkout = await authClient.flutterwave.transaction.initialize(
  {
    amount: 5_000,
    currency: "NGN",
    redirectUrl: new URL("/billing/flutterwave/callback", window.location.origin).href,
  },
  { throw: true },
);

window.location.assign(checkout.url);
```

Au retour, utilisez un seul identifiant avec
`authClient.flutterwave.transaction.verify({ transactionId })` ou
`authClient.flutterwave.transaction.verify({ txRef })`. Livrez la commande ou activez le service
après confirmation par le serveur d'un paiement réussi correspondant à la référence, au montant
et à la devise attendus.

## Options de facturation

- **Abonnements.** Définissez un `paymentPlanId` numérique pour confier les renouvellements par
  carte à Flutterwave. Omettez-le pour une gestion locale. Le tarif de base inclut le premier
  siège. Les sièges supplémentaires sont facturés au tarif `seatAmount`.
- **Organisations et paiements fractionnés.** Activez la facturation via le plugin d'organisation
  de Better Auth et passez un identifiant d'organisation autorisé comme `referenceId`. Autorisez
  séparément les sous-comptes Flutterwave existants qui pourront recevoir des paiements fractionnés.
- **Opérations serveur.** Le point d'entrée serveur exporte `chargeSubscriptionRenewal`,
  `processScheduledFlutterwaveCancellations`, `refundFlutterwaveTransaction`,
  `reconcileFlutterwaveTransaction`, `reconcileFlutterwaveRefunds` et `syncFlutterwavePlans`.
  Exécutez-les dans des routes ou tâches serveur dotées de leur propre autorisation. Réutilisez le
  même `renewalId` lors des tentatives de renouvellement. Une résiliation en fin de période nécessite
  une date de fin connue et une tâche planifiée.
- **Flutterwave v4.** `createFlutterwaveV4Adapter` permet de créer des paiements directs depuis le
  serveur. Utilisez les champs de carte chiffrés selon les exigences de Flutterwave. Utilisez l'URL
  de test pour valider l'intégration, réutilisez les clés d'idempotence lors des tentatives et
  rapprochez le paiement de la commande en attente avant de la traiter.
  [API v4 de Flutterwave](https://developer.flutterwave.com/v4.0.0/docs/authentication)

## Webhooks

Configurez `/api/auth/flutterwave/webhook` sous le chemin de base de Better Auth. Le plugin vérifie
`flutterwave-signature` sur le corps brut de la requête avec HMAC-SHA256 encodé en base64 et le
hash secret du webhook. Les anciens envois v3 utilisent `verif-hash`. Gardez vos callbacks
idempotents et préservez la contrainte d'unicité des événements lors des migrations. Pour un
événement v4 vérifié, récupérez le paiement et vérifiez sa correspondance avec la commande
en attente avant de la traiter.

## Exemples

Testez l’authentification et la facturation Flutterwave avec [TanStack Start](examples/tanstack/README.fr-FR.md),
[Next.js](examples/nextjs/README.md) ou [Hono](examples/hono/README.md).

```sh
npm create better-auth-flutterwave@latest mon-app -- --template nextjs
```

Choisissez `tanstack`, `nextjs` ou `hono`. TanStack Start est le choix par défaut. Le
générateur sera disponible sur npm après sa première publication. Des archives de modèles
sont aussi incluses dans les [versions GitHub](https://github.com/alexasomba/better-auth-flutterwave/releases).

Pour exporter directement depuis le dépôt après avoir installé ses dépendances :

```sh
pnpm starter:export tanstack ./flutterwave-starter
```

L’export utilise la version npm du plugin correspondant à ce dépôt. Pour une version encore
non publiée, exécutez `vp pack` puis `pnpm pack --pack-destination ./starter-pack`. Ajoutez
ensuite `--tarball ./starter-pack/<paquet>.tgz` à la commande d’export.

## Skills pour agents

Le package inclut [des skills pour agents](skills/) avec le code, dont des guides de paiement pour
[Next.js](skills/flutterwave-nextjs/SKILL.md) et [Hono](skills/flutterwave-hono/SKILL.md).

- Avec [pnpm 12.11 ou ultérieur](https://pnpm.io/agent-skills), installez le package directement
  dans votre projet et exécutez `pnpm approve` pour examiner ses skills. pnpm crée des liens vers
  les skills approuvées dans les répertoires d'agents configurés.
- Avec [TanStack Intent](https://tanstack.com/intent/latest/docs/getting-started/quick-start-consumers)
  installé dans votre projet, lancez `pnpm exec intent list` et chargez une skill par package et nom.

```sh
pnpm exec intent load better-auth-flutterwave#better-auth-flutterwave-setup
```

## Développement

```sh
vp install
vp pack
vp check
vp test
pnpm exec intent validate skills --check
```

MIT
