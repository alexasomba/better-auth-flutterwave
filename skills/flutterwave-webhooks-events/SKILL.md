---
name: flutterwave-webhooks-events
description: Verify Flutterwave webhook signatures in Better Auth. Use for modern HMAC-SHA256 signatures, legacy verif-hash, event deduplication, retries, and reconciliation.
metadata:
  library: "better-auth-flutterwave"
  library_version: "1.0.0" # x-release-please-version
compatibility: "Node.js >=22 and Better Auth >=1.4.22 <2"
---

# Flutterwave webhook signature verification and event handling

Authenticate Flutterwave webhook deliveries, deduplicate retries, and verify payment details with the provider before fulfillment.

Mount `/flutterwave/webhook` under the Better Auth base path. Preserve raw request bytes.
`flutterwave-signature` is a base64 HMAC-SHA256 digest using the separate webhook `secretHash`.
When present, the modern signature must be valid even if the legacy header is present. Legacy v3
deliveries can use `verif-hash` when the modern header is absent. The handler verifies signatures in
constant time and deduplicates authenticated deliveries with a unique event record.

Grant value only after server verification matches the expected reference, amount, currency, and
successful status. For v4 events, retrieve the charge and match it to the pending order.
Reconcile pending v3 transactions or refunds through the trusted server exports.

Callbacks must be idempotent and complete promptly. A busy claim or failed processing returns
HTTP 503. Abandoned claims can be retried after five minutes. External work can run again if a
process stops before recording its successful checkpoint.
