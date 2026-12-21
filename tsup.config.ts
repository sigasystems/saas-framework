import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: {
      index: "core/errors/index.ts",
    },
    format: ["esm", "cjs"],
    dts: true,
    clean: true,
    outDir: "dist",
  },
  {
    entry: {
      cli: "cli.ts",
    },
    format: ["cjs"],
    dts: false,
    outDir: "dist",
    banner: {
      js: "#!/usr/bin/env node",
    },
  },
]);
