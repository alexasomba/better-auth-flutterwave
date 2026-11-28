import { DatabaseSync } from "node:sqlite";
import { readFile, writeFile } from "node:fs/promises";
import type { BetterAuthOptions } from "better-auth";
import * as databaseExports from "better-auth/db";
import { createExampleAuthOptions } from "../src/lib/auth-config";

type MigrationModule = {
  getMigrations: (options: BetterAuthOptions) => Promise<{
    compileMigrations: () => Promise<string>;
  }>;
};

const migrationModulePath = "better-auth/db/migration";
const getMigrations =
  (databaseExports as Partial<MigrationModule>).getMigrations ??
  ((await import(migrationModulePath)) as MigrationModule).getMigrations;

const database = new DatabaseSync(":memory:");
try {
  const { authOptions } = createExampleAuthOptions(database, {
    BETTER_AUTH_URL: "http://localhost:3000",
    BETTER_AUTH_SECRET: "local-schema-generation-secret-do-not-use-in-production",
    FLUTTERWAVE_PUBLIC_KEY: "schema-only-public-key",
    FLUTTERWAVE_SECRET_KEY: "schema-only-secret-key",
    FLUTTERWAVE_SECRET_HASH: "schema-only-hash",
  });
  const migration = await getMigrations(authOptions);
  const generated = await migration.compileMigrations();
  // Older migrations can emit a second unique index for the inline UNIQUE slug.
  const schema = /^create table "organization" \([^\n]*"slug" text not null unique,/m.test(
    generated,
  )
    ? generated.replace(
        'create unique index "organization_slug_uidx" on "organization" ("slug");\n\n',
        "",
      )
    : generated;
  const sql = `-- Generated from the installed Better Auth and Flutterwave plugin schemas.\n${schema}\n`;
  const target = new URL("../migrations/0001_billing.sql", import.meta.url);
  if (process.argv.includes("--check")) {
    if ((await readFile(target, "utf8")) !== sql)
      throw new Error("Billing migration differs from current schemas");
  } else {
    await writeFile(target, sql);
  }
} finally {
  database.close();
}
