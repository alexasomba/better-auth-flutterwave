---
name: flutterwave-billing-flows
description: Build Flutterwave hosted checkout and server-side transaction verification with Better Auth. Use for one-time payments, callback handling, and native subscription enrollment.
metadata:
  library: "better-auth-flutterwave"
  library_version: "1.0.0" # x-release-please-version
compatibility: "Node.js >=22 and Better Auth >=1.4.22 <2"
---

# Flutterwave checkout and payment verification with Better Auth

Initialize Flutterwave checkout for a signed-in payer, verify the transaction on the server after the callback, and enroll card checkout in a native subscription when applicable.

1. For a signed-in user, call `authClient.flutterwave.transaction.initialize` with an absolute
   `redirectUrl` and either `plan`, `product`, or explicit `amount` and `currency`. The server
   resolves the payer email and establishes the local `txRef`. Configured catalog pricing takes precedence.
2. Redirect to the returned checkout `url`. On return, pass exactly one of numeric `transactionId`
   or `txRef` to `authClient.flutterwave.transaction.verify`.
3. Grant value after server verification confirms the successful status, expected `txRef`, amount,
   and currency. A browser redirect supplies identifiers to verify.

A native subscription starts with card checkout carrying a numeric `paymentPlanId`. Omit
`paymentPlanId` for local renewals. The v3 checkout rejects plans configured with a no-charge trial.

Use `createFlutterwaveV4Adapter` for direct v4 charges in trusted server code. Use Flutterwave-encrypted
card fields for card inputs. Reuse idempotency keys on retries and verify the charge against your
pending order. The Better Auth checkout and
subscription routes use v3.
