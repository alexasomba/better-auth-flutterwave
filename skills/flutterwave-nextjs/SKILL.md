---
name: flutterwave-nextjs
description: Integrate Better Auth Flutterwave payments in the Next.js App Router. Use for auth route handlers, client checkout, callback verification, and OpenNext Worker builds.
metadata:
  library: "better-auth-flutterwave"
  library_version: "1.0.1" # x-release-please-version
compatibility: "Node.js >=22 and Better Auth >=1.4.22 <2"
---

# Flutterwave payments in Next.js with Better Auth

1. Register `flutterwave()` in the server auth module. Read `FLUTTERWAVE_PUBLIC_KEY`,
   `FLUTTERWAVE_SECRET_KEY`, and `FLUTTERWAVE_SECRET_HASH` from server configuration. The starter
   uses `.env.local` for Next.js and Worker bindings for OpenNext. Supply `BETTER_AUTH_SECRET`
   in that server environment and set `BETTER_AUTH_URL` to the deployed origin. Replace the
   starter's memory adapter with a persistent adapter and apply the
   [billing schema](../flutterwave-schema-migrations/SKILL.md) before live payments.
2. In `app/api/auth/[...all]/route.ts`, export `GET` and `POST` from
   `toNextJsHandler(handleAuth)` imported from `better-auth/next-js`. The starter's server
   `handleAuth` delegates the original `Request` to Better Auth. This also serves
   `POST /api/auth/flutterwave/webhook` without reserializing its signed body.
3. Register `flutterwaveClient()` from `better-auth-flutterwave/client` with the React
   `createAuthClient()` in the browser client module. Initialize checkout from a signed-in Client
   Component and pass an absolute `redirectUrl` to `/billing/flutterwave/callback`. On return,
   read `tx_ref` and call `authClient.flutterwave.transaction.verify({ txRef })` while the session
   is available. Use the [server-side verification result](../flutterwave-billing-flows/SKILL.md)
   to decide whether to fulfill the purchase.
4. Run `pnpm typecheck` and `pnpm build`. For a Workers target, also run `pnpm build:worker` and
   `pnpm wrangler:dry-run`. Exercise sign-in, checkout, and the callback with sandbox credentials
   before enabling live payments.

[Next.js App Router starter](https://github.com/alexasomba/better-auth-flutterwave/tree/main/examples/nextjs)
