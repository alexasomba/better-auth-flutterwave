---
name: flutterwave-schema-migrations
description: Generate and migrate the Better Auth Flutterwave database schema. Use for new installs, schema changes, webhook event uniqueness, and Cloudflare D1 migrations.
metadata:
  library: "better-auth-flutterwave"
  library_version: "1.0.2" # x-release-please-version
compatibility: "Node.js >=22 and Better Auth >=1.4.22 <2"
---

# Better Auth Flutterwave database schema and migrations

Apply the Flutterwave billing schema with the Better Auth CLI and confirm that your database can claim webhook deliveries uniquely.

Generate the schema using the CLI for your installed Better Auth version and apply it using the
application database's migration workflow. Review changes to `flutterwaveTransaction`,
`flutterwaveSubscription`, `flutterwaveProduct`, `flutterwavePlan`, `flutterwaveWebhookEvent`,
and `flutterwaveRefund`. Keep local ownership, provider IDs, expected and charged amounts, dates,
and reusable credentials distinct.

Check the deployed database has a unique `flutterwaveWebhookEvent.eventId` constraint before
relying on concurrent webhook claims. Reusable payment tokens stay encrypted and out of
client-visible projections. Provider billing email belongs on the subscription record.

The TanStack example ships an initial D1 migration and `db:billing:check`. Use that migration on a
fresh D1 database. Apply reviewed incremental migrations to an existing database.
