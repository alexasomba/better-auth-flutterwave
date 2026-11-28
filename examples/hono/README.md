# Better Auth Flutterwave with Hono

This API demo mounts Better Auth and Flutterwave on Cloudflare Workers. It uses memory for
local exploration and loses session and billing data when the Worker restarts.

From a plugin checkout, run `pnpm install` and `pnpm exec vp pack` at the repository root first.

From this directory:

```sh
pnpm install
cp .dev.vars.example .dev.vars
pnpm dev
```

Set a local Better Auth secret in `.dev.vars` and use Flutterwave sandbox keys for checkout.
The Worker starts at [http://localhost:8787](http://localhost:8787).

1. Send `POST /api/auth/sign-in/anonymous` with a JSON body of `{}`. Retain the session cookie.
2. Read `GET /api/auth/flutterwave/config` for the local plan and product catalog.
3. Send `POST /api/auth/flutterwave/transaction/initialize` with a `plan` or `product` name and
   `redirectUrl` set to `http://localhost:8787/billing/flutterwave/callback`. Open the returned checkout URL.
4. Send `POST /api/auth/flutterwave/transaction/verify` with the callback's `txRef` and session cookie.
   Use the verification response before fulfilling payment.

`pnpm test` verifies the flow with a stub provider. `pnpm build` runs Wrangler's deployment dry-run.
