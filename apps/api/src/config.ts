import { existsSync } from "node:fs";
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

// Local dev reads the app's dotenv file; in production Dokploy injects the variables.
const dotenvPath = ".env";
if (existsSync(dotenvPath)) process.loadEnvFile(dotenvPath);

/** Validated environment variables: the app refuses to start if one is missing or invalid. */
export const env = createEnv({
  server: {
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().default(3000),
    DATABASE_URL: z.url(),
    REDIS_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    /** Public URL of this API, used by Better Auth for callbacks and cookies. */
    BETTER_AUTH_URL: z.url(),
    /** Back-office origin, allowed by CORS and trusted by Better Auth. */
    BACKOFFICE_URL: z.url(),
    /** Parent domain shared by the API and the back-office in production (e.g. `mimikyu.fr`). */
    COOKIE_DOMAIN: z.string().optional(),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
