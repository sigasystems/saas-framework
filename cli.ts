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
