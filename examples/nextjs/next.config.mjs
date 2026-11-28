import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

initOpenNextCloudflareForDev();

export default {
  outputFileTracingRoot: fileURLToPath(
    existsSync(new URL("./pnpm-lock.yaml", import.meta.url))
      ? new URL("./", import.meta.url)
      : new URL("../../", import.meta.url),
  ),
};
