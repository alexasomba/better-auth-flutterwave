---
name: better-auth-flutterwave-setup
description: Set up Flutterwave payments in Better Auth by registering the server and browser plugins, configuring credentials, and applying the initial database schema.
metadata:
  library: "better-auth-flutterwave"
  library_version: "1.0.2" # x-release-please-version
compatibility: "Node.js >=22 and Better Auth >=1.4.22 <2"
---

# Set up Flutterwave payments with Better Auth

Install `better-auth-flutterwave`, connect the server handler and browser client, and apply the database schema before accepting payments.

1. Install `better-auth` and `better-auth-flutterwave`. The default provider transport uses built-in fetch.
2. Add `flutterwave({ publicKey, secretKey, secretHash })` to the server's Better Auth plugins.
   Read credentials from server configuration and use the dashboard webhook secret hash for `secretHash`.
3. Register `flutterwaveClient()` from `better-auth-flutterwave/client` in the application auth client.
   Mount the Better Auth handler under the same base path used by the client.
4. Generate and apply the plugin schema using the CLI for the installed Better Auth version and
   the application's database migration workflow. Confirm the auth handler and a signed-in catalog
   request work before starting provider checkout.

Inject `fetch` or `flutterwaveClient` for a custom provider transport. Billing belongs to a local
user or organization; the server resolves the provider billing email from that authorized reference.
