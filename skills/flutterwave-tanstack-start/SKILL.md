---
name: flutterwave-tanstack-start
description: Integrate Flutterwave payments into TanStack Start with Better Auth. Use for authenticated checkout, callback verification, and scheduled billing on Cloudflare D1.
metadata:
  library: "better-auth-flutterwave"
  library_version: "1.0.0" # x-release-please-version
compatibility: "Node.js >=22 and Better Auth >=1.4.22 <2"
---

# Flutterwave payments in TanStack Start with Better Auth

Run Flutterwave checkout in a TanStack Start app and add Cloudflare D1 when billing records and scheduled renewals need to persist.

1. Attach Better Auth to a server route and keep payment credentials in server-only bindings.
   Register `flutterwaveClient()` in the browser and wait for hydration before enabling interactive auth controls.
2. Start checkout from an authenticated session and pass an absolute `redirectUrl`. On return,
   validate the numeric `transaction_id` or read `tx_ref`, then verify with exactly one locator.
   Show payment success after the server confirms verification.
3. Keep privileged billing operations inside independently authorized server functions or jobs.

To run this package's example from its repository root, run `vp install`, `vp pack`, and
`vp -C examples/tanstack run dev`. For persistent billing, use its D1 binding and Worker scheduled
handler. Apply the reviewed migration before starting `dev:billing`. Use the same configured
database for HTTP and scheduled work. The default memory demo is for interactive checkout tests.
