import fs from "node:fs";
import path from "node:path";

const command = process.argv[2];

if (command !== "init") {
  console.log("Usage: npx siga-saas init");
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
  "components.json",
  "next.config.ts",
  "prisma.config.ts",
  "proxy.ts",
  "tsconfig.json",
  "package.json",
];

console.log(`Scaffolding siga-saas into ${targetDir}...`);

for (const item of itemsToCopy) {
  const src = path.join(packageRoot, item);
  const dest = path.join(targetDir, item);

  if (!fs.existsSync(src)) continue;

  if (item === "package.json" && fs.existsSync(dest)) {
    const templatePkg = JSON.parse(fs.readFileSync(src, "utf8"));
    const targetPkg = JSON.parse(fs.readFileSync(dest, "utf8"));
    if (targetPkg.type === "commonjs") delete targetPkg.type;
    targetPkg.scripts = { ...templatePkg.scripts, ...targetPkg.scripts };
    targetPkg.dependencies = {
      ...templatePkg.dependencies,
      ...targetPkg.dependencies,
    };
    targetPkg.devDependencies = {
      ...templatePkg.devDependencies,
      ...targetPkg.devDependencies,
    };
    fs.writeFileSync(dest, JSON.stringify(targetPkg, null, 2) + "\n");
    continue;
  }

  fs.cpSync(src, dest, { recursive: true, force: false });
}

const envExample = path.join(targetDir, ".env.example");
const envFile = path.join(targetDir, ".env");
if (fs.existsSync(envExample) && !fs.existsSync(envFile)) {
  fs.copyFileSync(envExample, envFile);
}

console.log("\nDone! Next steps:");
console.log("  1. Update .env with your database and auth credentials");
console.log("  2. Run: npm install");
console.log("  3. Run: npx prisma migrate dev");
console.log("  4. Run: npm run dev");
