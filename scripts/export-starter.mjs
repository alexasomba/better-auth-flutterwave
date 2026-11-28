import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const root = realpathSync(fileURLToPath(new URL("..", import.meta.url)));
const templates = ["tanstack", "nextjs", "hono"];
const usage = "Usage: pnpm starter:export <tanstack|nextjs|hono> <destination> [--tarball <path>]";
const dependencyGroups = [
  "dependencies",
  "devDependencies",
  "optionalDependencies",
  "peerDependencies",
];

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function writeJson(path, value) {
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
}

function workspaceSetting(name) {
  const value = execFileSync("pnpm", ["config", "get", name, "--json"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  return value === "undefined" || value === "" ? undefined : JSON.parse(value);
}

function copyRegularFile(source, destination) {
  if (!lstatSync(source).isFile() || realpathSync(source) !== source) {
    throw new Error(`Starter input must be a regular file without symlinks: ${source}`);
  }
  mkdirSync(dirname(destination), { recursive: true });
  copyFileSync(source, destination);
}

function starterSourceFiles(source) {
  return execFileSync("git", ["ls-files", "-z", "--", relative(root, source)], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\0")
    .filter(Boolean)
    .map((path) => relative(source, resolve(root, path)))
    .filter((path) => {
      const filename = basename(path);
      return !/^(?:\.env|\.dev\.vars)(?:\.|$)/.test(filename) || filename.endsWith(".example");
    });
}

function exportStarter(demo, destination, tarball) {
  const source = join(root, "examples", demo);
  const library = readJson(join(root, "package.json"));
  const manifest = readJson(join(source, "package.json"));
  const catalogs = workspaceSetting("catalogs");
  const config = Object.fromEntries(
    [
      "allowBuilds",
      "minimumReleaseAge",
      "minimumReleaseAgeExclude",
      "overrides",
      "peerDependencyRules",
    ].map((name) => [name, workspaceSetting(name)]),
  );

  function catalogSpec(name, specifier) {
    if (!specifier.startsWith("catalog:")) return specifier;
    const catalog = specifier.slice("catalog:".length) || "default";
    const resolved = catalogs?.[catalog]?.[name];
    if (typeof resolved !== "string") {
      throw new Error(`Missing catalog dependency ${name} in ${catalog}`);
    }
    return resolved;
  }

  const vendorPath = `vendor/${library.name.split("/").at(-1)}-${library.version}.tgz`;
  if (tarball) {
    const packed = JSON.parse(
      execFileSync("tar", ["-xOf", tarball, "package/package.json"], { encoding: "utf8" }),
    );
    if (packed.name !== library.name || packed.version !== library.version) {
      throw new Error(`Expected a packed ${library.name}@${library.version} tarball`);
    }
  } else {
    config.minimumReleaseAgeExclude = [
      ...new Set([
        ...(config.minimumReleaseAgeExclude ?? []),
        `${library.name}@${library.version}`,
      ]),
    ];
  }

  for (const group of dependencyGroups) {
    for (const [name, specifier] of Object.entries(manifest[group] ?? {})) {
      const resolved =
        name === library.name
          ? tarball
            ? `file:./${vendorPath}`
            : library.version
          : catalogSpec(name, specifier);
      if (/^(?:catalog|workspace|link|file):/.test(resolved) && name !== library.name) {
        throw new Error(`Cannot export local dependency ${name}: ${resolved}`);
      }
      manifest[group][name] = resolved;
    }
  }
  manifest.packageManager = library.packageManager;
  manifest.license ??= library.license;

  for (const [selector, specifier] of Object.entries(config.overrides ?? {})) {
    const name = selector.replace(/@[^@/]*$/, "");
    config.overrides[selector] = catalogSpec(name, specifier);
  }

  mkdirSync(dirname(destination), { recursive: true });
  const staging = mkdtempSync(join(dirname(destination), ".starter-"));
  try {
    for (const path of starterSourceFiles(source)) {
      copyRegularFile(join(source, path), join(staging, path));
    }
    for (const path of [".node-version", "LICENSE"]) {
      copyRegularFile(join(root, path), join(staging, path));
    }

    writeJson(join(staging, "package.json"), manifest);
    // JSON is a YAML subset and lets pnpm parse its own standalone configuration.
    writeJson(join(staging, "pnpm-workspace.yaml"), config);

    const tsconfig = readJson(join(staging, "tsconfig.json"));
    if (tsconfig.compilerOptions.paths) {
      delete tsconfig.compilerOptions.paths[library.name];
      delete tsconfig.compilerOptions.paths[`${library.name}/client`];
    }
    writeJson(join(staging, "tsconfig.json"), tsconfig);

    const wrangler = join(staging, "wrangler.jsonc");
    writeFileSync(
      wrangler,
      readFileSync(wrangler, "utf8").replace(
        /("(?:VITE_BETTER_AUTH_URL|BETTER_AUTH_URL|URL)"\s*:\s*)"[^"]+"/g,
        '$1"http://localhost:3000"',
      ),
    );

    execFileSync(
      "pnpm",
      [
        "exec",
        "vp",
        "fmt",
        join(staging, "package.json"),
        join(staging, "pnpm-workspace.yaml"),
        join(staging, "tsconfig.json"),
      ],
      { cwd: root, stdio: "inherit" },
    );

    if (tarball) copyRegularFile(tarball, join(staging, vendorPath));
    if (lstatSync(destination, { throwIfNoEntry: false })) {
      throw new Error(`Destination already exists: ${destination}`);
    }
    renameSync(staging, destination);
  } finally {
    rmSync(staging, { force: true, recursive: true });
  }
}

try {
  const { positionals, values } = parseArgs({
    options: { tarball: { type: "string" } },
    allowPositionals: true,
  });
  const [demo, path] = positionals;
  if (positionals.length !== 2 || !templates.includes(demo) || path === "") {
    throw new Error(usage);
  }

  const destination = resolve(path);
  if (lstatSync(destination, { throwIfNoEntry: false })) {
    throw new Error(`Destination already exists: ${destination}`);
  }

  const tarballPath = values.tarball === undefined ? undefined : resolve(values.tarball);
  if (tarballPath && !lstatSync(tarballPath).isFile()) {
    throw new Error(`Tarball must be a regular file: ${tarballPath}`);
  }

  exportStarter(demo, destination, tarballPath && realpathSync(tarballPath));
  console.log(`Exported ${demo} starter to ${destination}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
