import { afterAll, beforeAll, describe, it } from "bun:test";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { AppModule } from "../src/app.module";
import { prisma, redis } from "../src/db";

// Needs the compose services (Postgres + Redis) and apps/api/.env.
describe("App (e2e)", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
    redis.disconnect();
  });

  it("GET /health is public", () => request(app.getHttpServer()).get("/health").expect(200));

  it("GET /me needs a session", () => request(app.getHttpServer()).get("/me").expect(401));
});
