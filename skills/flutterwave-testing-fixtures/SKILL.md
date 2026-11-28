---
name: flutterwave-testing-fixtures
description: Test Better Auth Flutterwave checkout, signed webhooks, renewals, and reconciliation. Use provider fixtures, Cloudflare D1 tests, or Flutterwave sandbox integration tests.
metadata:
  library: "better-auth-flutterwave"
  library_version: "1.0.0" # x-release-please-version
compatibility: "Node.js >=22 and Better Auth >=1.4.22 <2"
---

# Test Flutterwave payments and webhooks with Better Auth

Use Flutterwave response fixtures and signed webhook payloads to check transaction verification, duplicate events, and renewal behavior.

Use injected `fetch` or a typed `flutterwaveClient` fixture for deterministic unit tests. Match
the production response shape and exercise the real validation code. Verify the expected `txRef`,
amount, currency, and status before fulfillment. Include retries, malformed payloads, duplicate and
out-of-order events, concurrent updates, encrypted token renewal, and hosted checkout fallback as
they relate to the change.

Sign test webhook payloads over their exact bytes using HMAC-SHA256 and the test `secretHash`.
Compare the valid case with an invalid signature or altered body. Use the real migrated D1 test
fixture for scheduled cancellations and uniqueness when testing the persistent demo.

From the package repository run `vp test` for the local suite. Set `RUN_INTEGRATION_TESTS=true` for
the optional provider suite and use sandbox credentials. Treat skipped integration cases and
simulated provider checkout as distinct from live provider evidence.
