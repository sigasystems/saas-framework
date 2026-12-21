import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const command = args[0];
const force = args.includes("--force") || args.includes("-f");

if (command !== "init") {
  console.log("Usage: npx siga-saas init [--force]");
  process.exit(0);
}

const packageRoot = path.resolve(__dirname, "..");
const targetDir = process.cwd();

const itemsToCopy = [
  "app",
  "components",
  "core",
  "hooks",
  "lib",
  "prisma",
  "public",
  ".env.example",
  ".prettierignore",
  ".prettierrc",
  "commitlint.config.ts",
  "components.json",
  "eslint.config.mjs",
  "next.config.ts",
  "prisma.config.ts",
  "proxy.ts",
  "tsconfig.json",
];

const DEFAULT_GITIGNORE = `/node_modules
/.next/
/out/
/build
/dist/
.DS_Store
*.pem
npm-debug.log*
yarn-debug.log*
pnpm-debug.log*
.env*
!.env.example
.vercel
*.tsbuildinfo
next-env.d.ts
/lib/generated/prisma
`;

function sanitizePackageName(dirName: string): string {
  const sanitized = dirName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^[._-]+|[._-]+$/g, "");
  return sanitized || "saas-app";
}

function shouldCopyPath(srcPath: string): boolean {
  const relative = path.relative(packageRoot, srcPath).replace(/\\/g, "/");
  return relative !== "lib/generated" && !relative.startsWith("lib/generated/");
}

function buildTargetPackageJson(
  templatePkg: Record<string, unknown>,
  existingPkg: Record<string, unknown> | null
): Record<string, unknown> {
  const templateScripts = {
    ...((templatePkg.scripts as Record<string, string> | undefined) ?? {}),
  };
  delete templateScripts["build:pkg"];
  templateScripts.postinstall = "prisma generate";

  const templateDeps = {
    ...((templatePkg.dependencies as Record<string, string> | undefined) ?? {}),
  };
  const templateDevDeps = {
    ...((templatePkg.devDependencies as Record<string, string> | undefined) ?? {}),
  };
  delete templateDevDeps.tsup;

  const existingScripts = (existingPkg?.scripts as Record<string, string> | undefined) ?? {};
  const existingDeps = (existingPkg?.dependencies as Record<string, string> | undefined) ?? {};
  const existingDevDeps =
    (existingPkg?.devDependencies as Record<string, string> | undefined) ?? {};

  const nextPkg: Record<string, unknown> = {
    ...(existingPkg ?? {}),
    name:
      typeof existingPkg?.name === "string" && existingPkg.name.trim()
        ? existingPkg.name
        : sanitizePackageName(path.basename(targetDir)),
    version: typeof existingPkg?.version === "string" ? existingPkg.version : "0.1.0",
    private: true,
    scripts: {
      ...existingScripts,
      ...templateScripts,
    },
    dependencies: {
      ...templateDeps,
      ...existingDeps,
    },
    devDependencies: {
      ...templateDevDeps,
      ...existingDevDeps,
    },
  };

  if (templatePkg["lint-staged"]) {
    nextPkg["lint-staged"] = templatePkg["lint-staged"];
  }

  if (nextPkg.type === "commonjs") {
    delete nextPkg.type;
  }

  return nextPkg;
}

console.log(`Scaffolding siga-saas into ${targetDir}...`);

const skippedExisting: string[] = [];

for (const item of itemsToCopy) {
  const src = path.join(packageRoot, item);
  const dest = path.join(targetDir, item);

  if (!fs.existsSync(src)) continue;

  if (!force && fs.existsSync(dest)) {
    skippedExisting.push(item);
    continue;
  }

  fs.cpSync(src, dest, {
    recursive: true,
    force,
    filter: shouldCopyPath,
  });
}

const templatePkgPath = path.join(packageRoot, "package.json");
const targetPkgPath = path.join(targetDir, "package.json");
const templatePkg = JSON.parse(fs.readFileSync(templatePkgPath, "utf8")) as Record<string, unknown>;
const existingPkg = fs.existsSync(targetPkgPath)
  ? (JSON.parse(fs.readFileSync(targetPkgPath, "utf8")) as Record<string, unknown>)
  : null;

const mergedPkg = buildTargetPackageJson(templatePkg, existingPkg);
fs.writeFileSync(targetPkgPath, JSON.stringify(mergedPkg, null, 2) + "\n");

const envExample = path.join(targetDir, ".env.example");
const envFile = path.join(targetDir, ".env");
if (fs.existsSync(envExample) && !fs.existsSync(envFile)) {
  fs.copyFileSync(envExample, envFile);
}

const gitignorePath = path.join(targetDir, ".gitignore");
if (!fs.existsSync(gitignorePath)) {
  fs.writeFileSync(gitignorePath, DEFAULT_GITIGNORE);
}

if (skippedExisting.length > 0) {
  console.log(
    `\nSkipped existing items (pass --force to overwrite): ${skippedExisting.join(", ")}`
  );
}

console.log("\nDone! Next steps:");
console.log("  1. Update .env with your PostgreSQL DATABASE_URL and Better Auth secrets");
console.log("  2. Run: npm install");
console.log("  3. Run: npx prisma migrate deploy (or npx prisma migrate dev)");
console.log("  4. Run: npm run dev");
