import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Not `./src/config`: `prisma generate` must work without the app's runtime variables (CI, Docker build).
const dotenvPath = ".env";
if (existsSync(dotenvPath)) process.loadEnvFile(dotenvPath);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "bun src/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
