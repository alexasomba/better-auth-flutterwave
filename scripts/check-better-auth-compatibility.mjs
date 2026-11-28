import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const versions = process.argv.slice(2);
if (versions.length === 0) {
  throw new Error("Pass the Better Auth versions to test.");
}

const directory = mkdtempSync(join(tmpdir(), "flutterwave-better-auth-"));
const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
try {
  execFileSync("pnpm", ["pack", "--pack-destination", directory], { stdio: "pipe" });
  const tarball = readdirSync(directory).find((file) => file.endsWith(".tgz"));
  if (tarball === undefined) {
    throw new Error("pnpm pack did not produce a tarball.");
  }

  for (const [index, version] of versions.entries()) {
    const consumer = join(directory, String(index));
    const fixture = join(consumer, "smoke.mts");
    mkdirSync(consumer);
    writeFileSync(
      join(consumer, "package.json"),
      JSON.stringify({
        private: true,
        type: "module",
        packageManager: manifest.packageManager,
        dependencies: {
          "@opentelemetry/api": "1.9.1",
          "better-auth": version,
          [manifest.name]: `file:../${tarball}`,
        },
      }),
    );
    copyFileSync(new URL("./better-auth-compatibility.mts", import.meta.url), fixture);
    execFileSync(
      "pnpm",
      ["--dir", consumer, "install", "--strict-peer-dependencies", "--ignore-scripts"],
      { stdio: "inherit" },
    );
    execFileSync(
      "pnpm",
      [
        "exec",
        "tsc6",
        "--ignoreConfig",
        "--noEmit",
        "--skipLibCheck",
        "--strict",
        "--module",
        "nodenext",
        "--target",
        "es2022",
        "--types",
        "node",
        fixture,
      ],
      { stdio: "inherit" },
    );
    execFileSync(process.execPath, [fixture], { stdio: "inherit" });
    console.log(`Better Auth ${version} passed the packed Flutterwave consumer check.`);
  }
} finally {
  rmSync(directory, { recursive: true, force: true });
}
