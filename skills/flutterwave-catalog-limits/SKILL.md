---
name: flutterwave-catalog-limits
description: Configure Flutterwave payment plans and fixed-price products with Better Auth. Use for subscription seat pricing, team limits, and organization entitlements.
metadata:
  library: "better-auth-flutterwave"
  library_version: "1.0.0" # x-release-please-version
compatibility: "Node.js >=22 and Better Auth >=1.4.22 <2"
---

# Flutterwave payment plans, products, and seat limits

Configure Better Auth catalog pricing, sync provider payment plans, and enforce seat or team limits from application mutations.

Choose a server-configured plan or product for fixed-price checkout. A plan's base price includes
the first seat and each additional seat adds `seatAmount`. A product's price is multiplied by
`quantity`. The server uses the configured price and currency when a catalog item is supplied.

A numeric `paymentPlanId` selects provider-managed recurring billing. Plans without it use local
renewals. Use local product records for products and inventory. `syncFlutterwavePlans` synchronizes
provider payment plans from an authorized server, while products remain application-owned.

Call `checkSeatLimit` or `checkTeamLimit` from the relevant membership or team mutation. Use
`getOrganizationEntitlements` for read-only entitlement decisions scoped to the organization.
