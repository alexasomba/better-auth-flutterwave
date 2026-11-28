---
name: flutterwave-hono
description: Integrate Better Auth Flutterwave payments in a Hono API on Cloudflare Workers. Use for mounting auth routes, Worker bindings, hosted checkout callbacks, and Flutterwave webhooks.
metadata:
  library: "better-auth-flutterwave"
  library_version: "1.0.1" # x-release-please-version
compatibility: "Node.js >=22 and Better Auth >=1.4.22 <2"
---

# Flutterwave payments in Hono with Better Auth

1. Configure `flutterwave()` on the server with `FLUTTERWAVE_PUBLIC_KEY`, `FLUTTERWAVE_SECRET_KEY`,
   and `FLUTTERWAVE_SECRET_HASH` from Worker bindings. Match `BETTER_AUTH_URL` to the Worker origin
   and supply `BETTER_AUTH_SECRET` through the same bindings. Use `.dev.vars` for local Wrangler
   secrets. The starter uses an in-memory adapter for local testing. Choose a persistent adapter
   and apply the [billing schema](../flutterwave-schema-migrations/SKILL.md) before live payments.
2. Mount both methods on the Better Auth base path and pass the unconsumed request to the handler.

   ```ts
   app.on(["GET", "POST"], "/api/auth/*", async (c) => {
     const auth = await createAuth(c.env);
     return auth.handler(c.req.raw);
   });
   ```

   Keep catch-all handlers after this mount and preserve the raw body for
   `POST /api/auth/flutterwave/webhook`. See [webhook signatures and retries](../flutterwave-webhooks-events/SKILL.md).

3. Retain the payer's session cookie when calling the checkout and verification routes.
   The starter's `GET /billing/flutterwave/callback` returns `tx_ref` as `txRef` for
   `POST /api/auth/flutterwave/transaction/verify`. Apply the [server-side verification rules](../flutterwave-billing-flows/SKILL.md)
   before fulfillment.
4. Run the starter's tests with a stub provider. Verify that a session can initialize and verify
   its transaction and that an unauthenticated request to a protected payment route returns 401.
   Use `pnpm build` for Wrangler's deployment dry run.

[Hono Worker starter](https://github.com/alexasomba/better-auth-flutterwave/tree/main/examples/hono)
