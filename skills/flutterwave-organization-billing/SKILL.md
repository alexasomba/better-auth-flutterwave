---
name: flutterwave-organization-billing
description: Configure Flutterwave billing for Better Auth organizations. Use for organization checkout, billing permissions, or marketplace splits with approved subaccounts.
metadata:
  library: "better-auth-flutterwave"
  library_version: "1.0.3" # x-release-please-version
compatibility: "Node.js >=22 and Better Auth >=1.4.22 <2"
---

# Flutterwave organization billing and marketplace splits

Bill a Better Auth organization through an authorized local reference and configure Flutterwave subaccounts when the checkout requires a split.

Enable the Better Auth organization plugin and set `organization.enabled` for Flutterwave. Pass
the local organization ID as `referenceId`. Owners and admins can bill by default; use
`organization.billingRoles` or `subscription.authorizeReference` when your application needs a
different authorization policy. Keep the billing email used for provider-native enrollment on its
subscription record.

Configure marketplace splits separately with `marketplace.allowedSubaccountIds` and optional
`defaultSplit`. Use existing KYC-approved Flutterwave subaccounts. Keep organization IDs and
provider subaccount IDs separate, and apply the same reference authorization to checkout, listing,
and subscription actions.
