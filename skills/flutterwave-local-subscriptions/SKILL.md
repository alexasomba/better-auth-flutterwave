---
name: flutterwave-local-subscriptions
description: Implement Flutterwave local subscription renewals, tokenized payments, and period-end cancellation.
metadata:
  library: "better-auth-flutterwave"
  library_version: "0.4.3" # x-release-please-version
compatibility: "Node.js >=22 and Better Auth >=1.4.22 <2"
---

# Flutterwave local subscriptions

Omit `paymentPlanId` for a locally renewed subscription. Preserve its billing reference, group,
seats, paid period, and limits. Use the configured base price for the first seat and `seatAmount`
for additional seats. Keep reusable payment tokens encrypted and outside client output and logs.

Call `chargeSubscriptionRenewal` from an authorized server. Supply a stable `renewalId` and reuse it
for every retry of the same billing operation. The plugin prefers an encrypted reusable token and
falls back to hosted checkout while verification is pending. After a dispatch attempt, reconcile that
same transaction reference before deciding how to handle a provider rejection or missing result.

Schedule period-end cancellation only with a known paid `periodEnd`. Run
`processScheduledFlutterwaveCancellations` from an authorized scheduler, inspect the returned
`failed` IDs, and retry failures. Process another batch when `hasMore` is true. A cancellation can
be withdrawn while the local paid period is active. Start a new checkout to replace an ended local subscription.
