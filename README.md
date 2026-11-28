# Better Auth Flutterwave

[English](README.md) · [Español](README.es-ES.md) · [Français](README.fr-FR.md)

Add Flutterwave Standard Checkout, subscriptions, organization billing, and verified webhooks to Better Auth.

## Install

```bash
npm install better-auth better-auth-flutterwave
```

Requires Node.js 22 or newer and Better Auth `>=1.4.22 <2`. Tested with Better Auth 1.4.22, 1.5.6,
1.6.35, 1.7.7, and 1.7.28.

See the [API and compatibility policy](COMPATIBILITY.md).

## Configure

Add the server plugin to your Better Auth instance and keep these credentials in your server
environment. Set `FLUTTERWAVE_SECRET_HASH` to the separately configured webhook secret hash.

```ts
import { flutterwave } from "better-auth-flutterwave";

const payments = flutterwave({
  publicKey: process.env.FLUTTERWAVE_PUBLIC_KEY!,
  secretKey: process.env.FLUTTERWAVE_SECRET_KEY!,
  secretHash: process.env.FLUTTERWAVE_SECRET_HASH!,
});
```

Include `payments` in your server's `plugins` array. Generate the schema with the CLI for your
installed Better Auth version and apply it through your database's migration workflow.
[Better Auth CLI guide](https://better-auth.com/docs/concepts/cli)

```ts
import { createAuthClient } from "better-auth/client";
import { flutterwaveClient } from "better-auth-flutterwave/client";

export const authClient = createAuthClient({ plugins: [flutterwaveClient()] });
```

## Checkout

A signed-in user can start checkout with an amount and currency or a configured plan or product.
Configure server-priced plans and products for fixed-price purchases. The server resolves the
billing email and uses the configured price and currency for catalog purchases.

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

On return, pass exactly one locator to
`authClient.flutterwave.transaction.verify({ transactionId })` or
`authClient.flutterwave.transaction.verify({ txRef })`. Fulfill after server verification matches
the successful payment to the pending reference, amount, and currency.

## Billing options

- **Subscriptions.** Set a numeric `paymentPlanId` for Flutterwave-managed card renewals. Omit it for a
  locally managed plan. The first seat is included in the base amount and additional seats use
  `seatAmount`.
- **Organizations and splits.** Enable organization billing with the Better Auth organization plugin
  and pass an authorized organization ID as `referenceId`. Allowlist existing Flutterwave subaccounts
  separately for split payments.
- **Server operations.** The server export includes `chargeSubscriptionRenewal`,
  `processScheduledFlutterwaveCancellations`, `refundFlutterwaveTransaction`,
  `reconcileFlutterwaveTransaction`, `reconcileFlutterwaveRefunds`, and `syncFlutterwavePlans`.
  Call them from independently authorized server routes or jobs. Reuse the same `renewalId` for
  retries of a renewal. A period-end cancellation requires a known paid-period end and a scheduler.
- **Flutterwave v4.** `createFlutterwaveV4Adapter` supports separate server-side direct-charge
  integrations. Use Flutterwave-encrypted card fields for card inputs. Set the sandbox API URL
  during testing, reuse idempotency keys on retries, and verify charges against pending orders
  before fulfillment.
  [Flutterwave v4 API](https://developer.flutterwave.com/v4.0.0/docs/authentication)

## Webhooks

Configure `/api/auth/flutterwave/webhook` under your Better Auth base path. The plugin verifies
`flutterwave-signature` against the exact raw body using base64 HMAC-SHA256 and the webhook secret
hash. Legacy v3 deliveries use `verif-hash`. Keep callbacks idempotent and preserve the unique
webhook event constraint when migrating. A verified v4 event still requires retrieving the charge
and matching the pending order before fulfillment.

## Examples

Use the [TanStack Start](examples/tanstack/README.md), [Next.js](examples/nextjs/README.md), or
[Hono](examples/hono/README.md) example to try authentication and Flutterwave billing.

```sh
npm create better-auth-flutterwave@latest my-app -- --template nextjs
```

Choose `tanstack`, `nextjs`, or `hono`. TanStack Start is the default. The creator package becomes
available on npm after its first publication. The [GitHub Release](https://github.com/alexasomba/better-auth-flutterwave/releases)
also provides starter archives.

To export directly from the repository after installing its dependencies:

```sh
pnpm starter:export tanstack ./flutterwave-starter
```

The export uses this repository’s plugin version from npm. For an unpublished build, run
`vp pack` and `pnpm pack --pack-destination ./starter-pack`, then pass
`--tarball ./starter-pack/<package>.tgz` to the export command.

### Run the TanStack demo with Docker

From the repository root, run `docker compose up --build` and open <http://localhost:3000>.
The local demo uses in-memory data. Set `DEMO_PORT` to use a different localhost port.

To exercise Flutterwave checkout, put `FLUTTERWAVE_PUBLIC_KEY`, `FLUTTERWAVE_SECRET_KEY`, and
`FLUTTERWAVE_SECRET_HASH` from your sandbox account in a local `.env.docker` file. See the
[TanStack demo setup](examples/tanstack/README.md) for the remaining optional settings. Stop the
demo with `docker compose down`.

## Better Auth Flutterwave agent skills

- [Set up Flutterwave payments with Better Auth](skills/better-auth-flutterwave-setup/SKILL.md)
- [Flutterwave checkout and payment verification with Better Auth](skills/flutterwave-billing-flows/SKILL.md)
- [Flutterwave payment plans, products, and seat limits](skills/flutterwave-catalog-limits/SKILL.md)
- [Flutterwave browser client API for Better Auth](skills/flutterwave-client-api/SKILL.md)
- [Flutterwave subscription renewals and cancellations](skills/flutterwave-local-subscriptions/SKILL.md)
- [Flutterwave organization billing and marketplace splits](skills/flutterwave-organization-billing/SKILL.md)
- [Better Auth Flutterwave database schema and migrations](skills/flutterwave-schema-migrations/SKILL.md)
- [Flutterwave payments in TanStack Start with Better Auth](skills/flutterwave-tanstack-start/SKILL.md)
- [Flutterwave payments in the Next.js App Router](skills/flutterwave-nextjs/SKILL.md)
- [Flutterwave payments in Hono on Cloudflare Workers](skills/flutterwave-hono/SKILL.md)
- [Test Flutterwave payments and webhooks with Better Auth](skills/flutterwave-testing-fixtures/SKILL.md)
- [Flutterwave webhook signature verification and event handling](skills/flutterwave-webhooks-events/SKILL.md)

Install the package to discover the same guides with pnpm or TanStack Intent.

- With [pnpm 12.11 or newer](https://pnpm.io/agent-skills), install the package directly in your
  project and run `pnpm approve` to review its skills. pnpm links approved skills into your
  configured agent directories.
- With [TanStack Intent](https://tanstack.com/intent/latest/docs/getting-started/quick-start-consumers)
  installed in your project, use `pnpm exec intent list` and load a skill by its package and name.

```sh
pnpm exec intent load better-auth-flutterwave#better-auth-flutterwave-setup
```

## Development

See the [contributor guide](CONTRIBUTING.md) for issue reporting and release notes.

```sh
vp install
vp pack
vp check
vp test
pnpm exec intent validate skills --check
```

MIT
