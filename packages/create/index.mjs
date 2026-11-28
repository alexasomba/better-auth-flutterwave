#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { lstatSync, mkdirSync, mkdtempSync, renameSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const templates = ["tanstack", "nextjs", "hono"];
const usage =
  "Usage: npm create better-auth-flutterwave@latest <directory> [-- --template tanstack|nextjs|hono]";

function create(options) {
  const { positionals, values } = parseArgs({
    args: options,
    allowPositionals: true,
    options: {
      template: { type: "string", default: "tanstack" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  if (positionals.length !== 1 || !positionals[0].trim()) throw new Error(usage);
  if (!templates.includes(values.template)) {
    throw new Error(`Unknown template ${values.template}. Choose ${templates.join(", ")}.`);
  }

  const destination = resolve(positionals[0]);
  if (lstatSync(destination, { throwIfNoEntry: false })) {
    throw new Error(`Destination already exists: ${destination}`);
  }

  const archive = fileURLToPath(new URL(`./${values.template}-starter.tar.gz`, import.meta.url));
  mkdirSync(dirname(destination), { recursive: true });
  const staging = mkdtempSync(join(dirname(destination), ".flutterwave-"));
  try {
    execFileSync("tar", ["-xzf", archive, "--strip-components=1", "-C", staging], {
      stdio: ["ignore", "ignore", "inherit"],
    });
    if (lstatSync(destination, { throwIfNoEntry: false })) {
      throw new Error(`Destination already exists: ${destination}`);
    }
    renameSync(staging, destination);
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }

  console.log(`Created the ${values.template} starter in ${destination}`);
  console.log(
    "Open that directory, then run pnpm install and follow the README to start the demo.",
  );
}

try {
  create(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
