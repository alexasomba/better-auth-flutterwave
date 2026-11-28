---
name: flutterwave-webhooks-events
description: Configure Flutterwave webhook signatures, event deduplication, retry behavior, and server verification.
metadata:
  library: "better-auth-flutterwave"
  library_version: "1.0.0" # x-release-please-version
compatibility: "Node.js >=22 and Better Auth >=1.4.22 <2"
---

# Flutterwave webhooks and events

Mount `/flutterwave/webhook` under the Better Auth base path. Preserve raw request bytes.
`flutterwave-signature` is a base64 HMAC-SHA256 digest using the separate webhook `secretHash`.
Legacy v3 deliveries use `verif-hash`. The handler verifies headers in constant time and deduplicates
authenticated deliveries with a unique event record.

Grant value only after server verification matches the expected reference, amount, currency, and
successful status. For v4 events, retrieve the charge and match it to the pending order.
Reconcile pending v3 transactions or refunds through the trusted server exports.

Callbacks must be idempotent and complete promptly. A busy claim or failed processing returns
HTTP 503. Abandoned claims can be retried after five minutes. External work can run again if a
process stops before recording its successful checkpoint.
