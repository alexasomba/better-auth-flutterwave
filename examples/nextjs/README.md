# Better Auth Flutterwave with Next.js

The Next.js App Router demo signs in guests, lists a plan and product catalog, starts sandbox
checkout, and verifies the returned payment reference on the server. It uses memory for local
exploration and loses session and billing data on restart.

From a plugin checkout, run `pnpm install` and `pnpm exec vp pack` at the repository root first.

From this directory:

```sh
pnpm install
cp .env.example .env.local
pnpm dev
```

Set a local Better Auth secret in `.env.local` and use Flutterwave sandbox keys for checkout.
Visit [http://localhost:3000](http://localhost:3000), sign in as a guest, and select a product or
plan. After Flutterwave returns to the demo, use **Verify payment**.

`pnpm typecheck` and `pnpm build` validate Next.js. For the Cloudflare Worker build, run
`pnpm build:worker` and `pnpm wrangler:dry-run`. Set the Worker environment in `.dev.vars` for
local preview with `pnpm preview:worker`.
