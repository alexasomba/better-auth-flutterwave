# Better Auth Flutterwave

[English](README.md) · [Español](README.es-ES.md) · [Français](README.fr-FR.md)

A TypeScript-first [Better Auth](https://www.better-auth.com) plugin for Flutterwave v3 payments.
It supports Flutterwave Standard checkout, verified one-time payments, native payment-plan
subscriptions, locally managed subscriptions, organization billing, marketplace split payments,
webhooks, refunds, and reconciliation.

## Install

```bash
npm install better-auth better-auth-flutterwave
```

The plugin supports Better Auth `>=1.4.22 <2`. The packed package is tested against 1.4.22, 1.5.6, 1.6.35, 1.7.7, and 1.7.28. The TanStack demo uses 1.7.28.

Node.js 22.22.2 or newer is required. Development and CI use Node 22.23.3, pinned in `.node-version`, and pnpm 12.11.2. The current jsdom test environment sets the minimum Node 22 patch level.

## Configure

```env
FLUTTERWAVE_PUBLIC_KEY=FLWPUBK_TEST-...
FLUTTERWAVE_SECRET_KEY=FLWSECK_TEST-...
FLUTTERWAVE_SECRET_HASH=your-dashboard-webhook-secret-hash
BETTER_AUTH_SECRET=...
BETTER_AUTH_URL=http://localhost:3000
```

```ts
import { betterAuth } from "better-auth";
import { organization } from "better-auth/plugins";
import { flutterwave } from "better-auth-flutterwave";

export const auth = betterAuth({
  plugins: [
    organization(),
    flutterwave({
      publicKey: process.env.FLUTTERWAVE_PUBLIC_KEY!,
      secretKey: process.env.FLUTTERWAVE_SECRET_KEY!,
      secretHash: process.env.FLUTTERWAVE_SECRET_HASH!,
      subscription: {
        enabled: true,
        plans: [
          {
            name: "pro",
            paymentPlanId: 12345,
            amount: 5_000,
            currency: "NGN",
            interval: "monthly",
          },
          {
            name: "starter",
            amount: 2_000,
            currency: "NGN",
            interval: "monthly",
          },
        ],
      },
      organization: { enabled: true },
      marketplace: {
        allowedSubaccountIds: ["RS_1234567890"],
      },
    }),
  ],
});
```

The plugin calls Flutterwave's v3 API with Node's built-in `fetch`; you do not need a separate
Flutterwave SDK dependency. Inject `flutterwaveClient` for a custom provider boundary or `fetch` for
tests and controlled transports.

### Flutterwave v4 server API

For new direct-charge integrations, the server entry point also exports
`createFlutterwaveV4Adapter`. It uses OAuth client credentials, refreshes its cached token at least
60 seconds before expiry, and exposes customer, encrypted card payment-method, charge, charge
authorization, charge retrieval, and refund operations. Configure the sandbox base URL explicitly
as `https://developersandbox-api.flutterwave.com`; the default base URL is production.
These operations follow Flutterwave's [v4 authentication](https://developer.flutterwave.com/v4.0.0/docs/authentication),
[card](https://developer.flutterwave.com/v4.0.0/docs/card),
[charge](https://developer.flutterwave.com/v4/reference/charges_post), and
[refund](https://developer.flutterwave.com/v4/reference/refunds_post) APIs.

```ts
import { createFlutterwaveV4Adapter } from "better-auth-flutterwave";

const flutterwaveV4 = createFlutterwaveV4Adapter({
  clientId: process.env.FLW_V4_CLIENT_ID!,
  clientSecret: process.env.FLW_V4_CLIENT_SECRET!,
  apiBaseUrl:
    process.env.NODE_ENV === "production"
      ? "https://f4bexperience.flutterwave.com"
      : "https://developersandbox-api.flutterwave.com",
});
```

Supply a stable, unique idempotency key for every write and reuse it when retrying. Card methods
accept only Flutterwave-encrypted card fields and a nonce; never send raw PAN or CVV to this server
adapter. The v4 adapter is a provider transport for trusted server routes. It does not create local
Better Auth billing rows or fulfill a v4 charge automatically; verify the charge and match its
reference, amount, currency, and customer to your own pending order before granting value. Existing
Better Auth checkout and subscription routes continue to use v3 Standard Checkout and payment plans.

Configure the client plugin:

```ts
import { createAuthClient } from "better-auth/client";
import { flutterwaveClient } from "better-auth-flutterwave/client";

export const authClient = createAuthClient({
  plugins: [flutterwaveClient({ subscription: true })],
});
```

Then generate the Better Auth schema and apply it with your database migration workflow:

```bash
npx @better-auth/cli generate
```

For supported direct-migration setups, you can instead run:

```bash
npx @better-auth/cli migrate
```

## Checkout and verification

Flutterwave Standard checkout requires an amount, currency, redirect URL, and billing email. The
browser supplies the amount and currency directly or selects a configured plan/product; the server
resolves billing email from the authenticated user or authorized organization owner. The plugin
generates a unique `txRef`.

For a configured plan or product, its server-side currency and price always take precedence over
browser overrides. A plan's base amount includes the first seat; each additional seat adds
`seatAmount`. Product prices are multiplied by `quantity`. Explicit browser amount/currency values
apply only to a payment without a configured plan or product.

```ts
const checkout = await authClient.flutterwave.transaction.initialize(
  {
    amount: 5_000,
    currency: "NGN",
    redirectUrl: `${window.location.origin}/billing/flutterwave/callback`,
  },
  { throw: true },
);

window.location.assign(checkout.url);
```

After redirect, send exactly one transaction locator to the verification action:

```ts
await authClient.flutterwave.transaction.verify({
  transactionId: Number(searchParams.get("transaction_id")),
});
```

Fulfillment only happens after server-side verification confirms the transaction status, `txRef`,
amount, and currency. A redirect or webhook payload alone is never proof of payment.

The typed browser surface is intentionally limited to:

- `authClient.flutterwave.transaction.initialize`, `verify`, and `list`
- `authClient.subscription.create`, `upgrade`, `cancel`, `restore`, and `list`
- Read-only provider configuration and local catalog actions under `authClient.flutterwave`

Reconciliation, renewals, remote plan synchronization, refunds, and subaccount administration are
trusted-server operations and are not exposed to browser clients.

## Subscription models

### Flutterwave-native plans

Set a numeric `paymentPlanId` on a configured plan. Enrollment starts with a card checkout carrying
that plan ID. After verification, the plugin resolves the Flutterwave subscription using the
verified transaction, immutable billing email, and payment plan.

Flutterwave has no separate “create subscription” endpoint for this flow. Provider-native plans do
not pretend to support provider-side trials or prorated mutations.

### Locally managed plans

Omit `paymentPlanId` for a locally renewed subscription. The plugin stores the subscription,
group, seat count, and entitlement configuration locally. Automated trial transitions, scheduled
plan mutations, and proration orchestration are not part of the initial release.

Trusted-server renewal prefers that encrypted token. If no token is available, renewal creates a
hosted checkout and remains pending until the resulting payment is verified.

## Organization and marketplace billing

Organization billing controls local ownership and authorization. Flutterwave billing identity is
an email; the plugin does not create or persist a fictional Flutterwave customer record on users or
organizations.

Marketplace split payments are a separate concern. Configure existing, KYC-approved Flutterwave
subaccount IDs in `marketplace.allowedSubaccountIds`. Per-checkout overrides must be authorized and
must reference the allowlist. The plugin does not provision subaccounts or automatically equate an
organization with a Flutterwave subaccount.

## Webhooks

Point Flutterwave at your Better Auth Flutterwave webhook endpoint. The plugin verifies v4
`flutterwave-signature` values as base64 HMAC-SHA256 digests of the exact raw request body, and
accepts the v3 `verif-hash` header for legacy v3 deliveries, as described in the
[v4](https://developer.flutterwave.com/v4.0.0/docs/webhooks) and
[v3](https://developer.flutterwave.com/docs/webhooks) webhook guides. Both comparisons are constant-time and
use the separately configured `secretHash`. It records idempotency state and re-verifies v3 payment
transactions before granting value. V4 event payloads are delivered to `onEvent` after signature
verification and deduplication; retrieve the v4 charge and match it to a pending order before
granting value. Keep custom `onEvent` work short so the endpoint can acknowledge within Flutterwave's
timeout.

Callback and reconciliation failures return a retryable HTTP 503. Webhook processing uses a
database claim to prevent simultaneous callbacks for the same event, and an abandoned claim can
be retried after five minutes. Payment, subscription lifecycle, and `onEvent` callbacks must be
idempotent: a crash after external work but before recording completion can cause a later retry to
execute a callback again. A provider cancellation notification preserves access through a future
scheduled paid-period end; immediate cancellations end access when processed.

Verified-payment lifecycle hooks share a durable fulfillment record across browser verification,
webhooks, and reconciliation. The record retains initial subscription intent before activation and
checkpoints each successful hook. A failed initial hook is retried even after the subscription becomes
active; successful earlier hooks are skipped. Fulfillment records use the existing event table and
five-minute leases, so concurrent requests retry instead of dispatching the same hooks simultaneously.
Handlers must still be idempotent if external work succeeds before its checkpoint is stored.

Do not parse and reserialize the request before signature verification. Do not use the API
`secretKey` as the webhook secret hash.

Polling and reconciliation are provided for pending v3 transactions and refunds. Native v3
subscription state is updated from verified payment events and uniquely matched provider
cancellation events; local subscription reconciliation is not currently exposed.

## Trusted server operations

Privileged operations are exported from the server entry point:

```ts
import {
  chargeSubscriptionRenewal,
  processScheduledFlutterwaveCancellations,
  reconcileFlutterwaveRefunds,
  reconcileFlutterwaveTransaction,
  refundFlutterwaveTransaction,
  syncFlutterwavePlans,
} from "better-auth-flutterwave";
```

They require a trusted Better Auth endpoint context plus the same Flutterwave options used by the
plugin. Call them only from independently authorized server routes, queue consumers, or scheduled
jobs:

- `syncFlutterwavePlans` imports remote Flutterwave payment plans into namespaced local records.
- `chargeSubscriptionRenewal` uses an encrypted reusable token when available, otherwise returns a
  hosted-checkout URL and leaves renewal pending.
- `refundFlutterwaveTransaction` starts a full or partial asynchronous refund.
- `reconcileFlutterwaveTransaction` polls and verifies a pending transaction.
- `reconcileFlutterwaveRefunds` refreshes pending refund records.
- `processScheduledFlutterwaveCancellations` executes due cancellation requests, canceling native
  subscriptions through Flutterwave if needed and ending local subscriptions. New native
  cancellation requests stop provider billing immediately while preserving access until the paid
  period ends; withdrawing that request reactivates provider billing. Run the processor from your
  scheduler at period end, inspect returned `failed` IDs, and retry failures. Each
  invocation processes up to 100 requests by default (maximum 1,000); `hasMore` indicates that
  another batch may be needed. Scheduling requires a known paid `periodEnd`; legacy records must
  be reconciled first or canceled immediately.

Renewal jobs should supply a stable `renewalId` and reuse it for every retry of the same billing
intent. Without one, the plugin reserves the current paid-period end (or the initial period).
New renewal intents are rejected before a future paid period ends. A pending transaction and dispatch intent are saved
before charging. Once dispatch starts, retries verify that same reference and never initiate another
charge, even if the provider response or subsequent verification was lost. A provider rejection or
an unverifiable reference requires reconciliation or operator investigation; it does not authorize a
new charge. Hosted-checkout retries return the saved URL. No provider-side idempotency guarantee is
assumed. Completed `renewalId` retries return the original verified payment.

For v3 refunds, `completed` means initiated and awaiting disbursement. Reconciliation also polls
`processing`, `pending-momo`, and `pending`, and accepts only successful fetch responses with the
expected refund ID. Method-specific terminal statuses such as `completed-mpgs` and
`completed-bank-transfer` indicate successful disbursement. See the
[Flutterwave v3 refund lifecycle](https://developer.flutterwave.com/docs/refunds).

Cancellation and restoration accept either the local subscription `id` or a numeric Flutterwave
`subscriptionId`. A scheduled local cancellation can be withdrawn while its paid period is still
active. A local subscription that has already ended requires a new checkout. Renewal calculates
the same seat price as checkout and rejects canceled or provider-managed subscriptions.

## Release and downstream updates

Release Please opens the version/change-log PR after reviewed changes reach `main`. Merging that
release PR creates the version tag and triggers the tag-pinned npm trusted-publishing workflow.
The npm trusted publisher must reference this repository and `.github/workflows/release-please.yml`.
The workflow requires Node 22.23.3, the locked pnpm version, library tests, a package build, package/type
lint, and the downstream example/schema checks. A branch push or ordinary application build does
not publish this package.

Consumers must use a release containing the new scheduled-cancellation export before importing
it; the previously published 0.2.1 release does not include these changes. The example uses
`workspace:*` and therefore follows the library in this checkout. External consumers must update
their dependency and lockfile after publication, review billing schema constraints, and wire the
processor into their authorized scheduler. See [the persistent example setup](examples/tanstack/README.md)
for the D1 migration and Cron Trigger configuration. This repository does not automatically
upgrade or deploy external applications.

## Packaged agent skills

The npm package ships version-matched coding-agent skills in its `skills/` directory. They help an
agent implement the supported Flutterwave API, data model, security rules, and examples without
guessing provider behavior.

Install the skill linker in your application and run its one-time setup:

```bash
npm install --save-dev skills-npm
npx skills-npm setup
```

`skills-npm setup` adds a `prepare` hook and links skills from installed npm packages into the
locations detected for Codex, Claude Code, Cursor, and other supported agents. To select only this
package, create:

```ts
// skills-npm.config.ts
import { defineConfig } from "skills-npm";

export default defineConfig({
  include: ["better-auth-flutterwave"],
});
```

Refresh the links with `npx skills-npm --force`, or preview changes with
`npx skills-npm --dry-run`.

| Skill                               | Use it for                                               |
| ----------------------------------- | -------------------------------------------------------- |
| `$better-auth-flutterwave-setup`    | Initial server/client setup, credentials, and migrations |
| `$flutterwave-billing-flows`        | Checkout, verification, and subscription flows           |
| `$flutterwave-client-api`           | Typed browser actions and client/server boundaries       |
| `$flutterwave-local-subscriptions`  | Encrypted token renewal and hosted-checkout fallback     |
| `$flutterwave-organization-billing` | Organization ownership, roles, and split payments        |
| `$flutterwave-catalog-limits`       | Plans, local products, inventory, seats, and limits      |
| `$flutterwave-webhooks-events`      | Webhook signatures, idempotency, and re-verification     |
| `$flutterwave-schema-migrations`    | Namespaced schema generation and migrations              |
| `$flutterwave-testing-fixtures`     | Unit, sandbox, webhook, and reconciliation tests         |
| `$flutterwave-tanstack-start`       | TanStack Start integration                               |

Invoke a skill explicitly in your agent prompt:

```text
Use $better-auth-flutterwave-setup to add Better Auth Flutterwave to this application.
```

```text
Use $flutterwave-webhooks-events to review my webhook route and add signature tests.
```

```text
Use $flutterwave-organization-billing to implement organization checkout with allowlisted splits.
```

Including the `$skill-name` in the prompt is the most portable explicit invocation form.

## Data model

Provider-owned records are namespaced so this plugin can coexist with other billing providers:

- `flutterwaveTransaction`
- `flutterwaveSubscription`
- `flutterwaveProduct` (local catalog only)
- `flutterwavePlan`
- `flutterwaveWebhookEvent`
- `flutterwaveRefund`

The Paystack plugin is being aligned incrementally with this provider-namespaced approach. Its
transaction, catalog, and webhook records are provider-namespaced today; its legacy generic
subscription table remains compatibility-sensitive until the planned migration is released. The
two existing plugins can still be installed together because Flutterwave's subscription and other
provider records are namespaced separately. Shared application behavior should rely on each
provider's normalized lifecycle fields and reference authorization rather than assuming that either
provider exposes the other's customer or subscription identifiers.

Public identifiers use Flutterwave-native names: `txRef`, `transactionId`, `flwRef`,
`paymentPlanId`, `subscriptionId`, `secretHash`, and `subaccountId`.

## Provider transport

Provider requests use Flutterwave's v3 HTTP API with bearer authentication and validate response
envelopes before returning data to the plugin. The adapter accepts injected `fetch` and
`flutterwaveClient` implementations for tests and custom transports.

## Development

This repository uses [Vite+](https://viteplus.dev). `vp check` uses its native TypeScript checker. Declaration builds still require the compiler API provided by the maintained `@typescript/typescript6` compatibility package; Vite+ 1.1.0 explicitly rejects the TypeScript 7 compiler API for this mode.

Commands:

```bash
vp install
vp check
vp test
vp pack
pnpm run lint:types
pnpm run lint:package
```

Integration tests require Flutterwave sandbox credentials and are opt-in:

```bash
RUN_INTEGRATION_TESTS=true vp test
```

## License

MIT
