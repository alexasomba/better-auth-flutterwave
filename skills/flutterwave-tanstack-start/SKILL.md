---
name: flutterwave-tanstack-start
description: Integrate Better Auth Flutterwave into TanStack Start and configure D1-backed scheduled billing.
metadata:
  library: "better-auth-flutterwave"
  library_version: "0.4.3" # x-release-please-version
compatibility: "Node.js >=22 and Better Auth >=1.4.22 <2"
---

# Flutterwave with TanStack Start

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
