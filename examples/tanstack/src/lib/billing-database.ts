import type { D1Database } from "@cloudflare/workers-types";
import type { BetterAuthOptions } from "better-auth";
import { D1Dialect } from "kysely-d1";

export function createBillingDatabase(database: D1Database) {
  // Better Auth versions before native D1 support also accept a SQLite dialect.
  return {
    dialect: new D1Dialect({ database }),
    type: "sqlite",
    transaction: false,
  } satisfies BetterAuthOptions["database"];
}
