import { PrismaPg } from "@prisma/adapter-pg";
import { Redis } from "ioredis";
import { env } from "./config";
import { PrismaClient } from "./generated/prisma/client";

/** Single Prisma client, shared by Nest (injected as `PrismaClient`) and Better Auth. */
export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
});

/** Single Redis connection: Better Auth sessions and rate limiting. */
export const redis = new Redis(env.REDIS_URL);
