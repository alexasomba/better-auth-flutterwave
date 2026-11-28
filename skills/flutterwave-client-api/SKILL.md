---
name: flutterwave-client-api
description: Wire or review Better Auth Flutterwave browser actions for transactions, subscriptions, and catalog reads.
metadata:
  library: "better-auth-flutterwave"
  library_version: "1.0.0" # x-release-please-version
compatibility: "Node.js >=22 and Better Auth >=1.4.22 <2"
---

# Flutterwave client API

Register `flutterwaveClient()` through the package's `/client` export. Use
`authClient.flutterwave.transaction.initialize`, `.verify`, and `.list` for payments and
`authClient.subscription.create`, `.upgrade`, `.cancel`, `.restore`, and `.list` for subscriptions.

Read the configured catalog with `authClient.flutterwave.config()`, `.listPlans()`, or
`.listProducts()`. Await `{ data, error }` by default or pass `{ throw: true }` to supported
actions and handle rejected requests. Use one locator when verifying a transaction.

Keep local `referenceId`, payment `txRef`, provider `transactionId` and `flwRef`, and recurring
`paymentPlanId` and `subscriptionId` distinct. Renewal, reconciliation, refunds, and plan sync
belong in independently authorized server workflows.
