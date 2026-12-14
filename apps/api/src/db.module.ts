import { Global, Module } from "@nestjs/common";
import { prisma } from "./db";
import { PrismaClient } from "./generated/prisma/client";

/** Makes `PrismaClient` injectable in every module without importing this one. */
@Global()
@Module({
  providers: [{ provide: PrismaClient, useValue: prisma }],
  exports: [PrismaClient],
})
export class DbModule {}
