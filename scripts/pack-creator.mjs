import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const source = join(root, "packages/create");

function readManifest(path) {
  return JSON.parse(readFileSync(join(path, "package.json"), "utf8"));
}

function packCreator(starters, destination) {
  const library = readManifest(root);
  const creator = readManifest(source);
  creator.version = library.version;
  delete creator.private;

  mkdirSync(destination, { recursive: true });
  const staged = mkdtempSync(join(tmpdir(), "create-flutterwave-"));
  try {
    for (const file of creator.files) {
      if (file.endsWith("-starter.tar.gz")) {
        const archive = join(starters, file);
        const archiveRoot = file.slice(0, -".tar.gz".length);
        const starter = JSON.parse(
          execFileSync("tar", ["-xOf", archive, `${archiveRoot}/package.json`], {
            encoding: "utf8",
          }),
        );
        const dependency = starter.dependencies?.[library.name];
        if (
          dependency !== library.version &&
          dependency !== `file:./vendor/${library.name}-${library.version}.tgz`
        ) {
          throw new Error(`${file} must use ${library.name}@${library.version}`);
        }
        copyFileSync(archive, join(staged, file));
      } else {
        copyFileSync(join(source, file), join(staged, file));
      }
    }
    copyFileSync(join(source, "README.md"), join(staged, "README.md"));
    copyFileSync(join(root, "LICENSE"), join(staged, "LICENSE"));
    writeFileSync(join(staged, "package.json"), JSON.stringify(creator, null, 2) + "\n");

    const [{ filename }] = JSON.parse(
      execFileSync(
        "npm",
        ["pack", "--ignore-scripts", "--json", "--pack-destination", destination],
        {
          cwd: staged,
          encoding: "utf8",
        },
      ),
    );
    console.log(join(destination, filename));
  } finally {
    rmSync(staged, { force: true, recursive: true });
  }
}

try {
  const args = process.argv.slice(2);
  if (args.length !== 2 || args.some((arg) => !arg.trim())) {
    throw new Error("Usage: pnpm creator:pack <starter-archive-directory> <output-directory>");
  }
  packCreator(...args.map((path) => resolve(path)));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
