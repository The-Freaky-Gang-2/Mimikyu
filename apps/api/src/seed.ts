import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { prisma, redis } from "./db";

/** Creates the first back-office account (public sign-up is disabled). Safe to run twice. */
async function seed() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) throw new Error("SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required");

  if (await prisma.user.findUnique({ where: { email } })) {
    console.log(`Admin ${email} already exists`);
    return;
  }
  const id = randomUUID();
  await prisma.user.create({
    data: {
      id,
      email,
      name: "Admin",
      emailVerified: true,
      accounts: {
        create: {
          id: randomUUID(),
          accountId: id,
          providerId: "credential",
          password: await hashPassword(password),
        },
      },
    },
  });
  console.log(`Admin ${email} created`);
}

void seed().finally(async () => {
  await prisma.$disconnect();
  redis.disconnect();
});
