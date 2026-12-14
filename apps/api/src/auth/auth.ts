import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { env } from "../config";
import { prisma, redis } from "../db";

/**
 * Better Auth instance, mounted on `/api/auth/*` in `main.ts`.
 * Back-office accounts are created by the seed (`bun run db:seed`): public sign-up is off.
 */
export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.BACKOFFICE_URL],
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  secondaryStorage: {
    get: (key) => redis.get(key),
    set: async (key, value, ttl) => {
      if (ttl) await redis.set(key, value, "EX", ttl);
      else await redis.set(key, value);
    },
    getAndDelete: (key) => redis.getdel(key),
    delete: async (key) => {
      await redis.del(key);
    },
    increment: async (key, ttl) => {
      const count = await redis.incr(key);
      if (count === 1) await redis.expire(key, ttl);
      return count;
    },
  },
  rateLimit: { storage: "secondary-storage" },
  emailAndPassword: { enabled: true, disableSignUp: true },
  // api.x.fr and bo.x.fr only share the session cookie if it is set on the parent domain.
  advanced: env.COOKIE_DOMAIN
    ? { crossSubDomainCookies: { enabled: true, domain: env.COOKIE_DOMAIN } }
    : undefined,
});

export type Auth = typeof auth;
