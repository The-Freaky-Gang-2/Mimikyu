import { Controller, Get, Req, ServiceUnavailableException } from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import { type User, userSchema } from "@repo/shared";
import { type AuthenticatedRequest, Public } from "./auth/auth.guard";
import { PrismaClient } from "./generated/prisma/client";

@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaClient) {}

  /** Liveness and database check, used by the Dokploy health check. */
  @Public()
  @Get("health")
  async health(): Promise<{ status: "ok" }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException("Database unreachable");
    }
    return { status: "ok" };
  }

  /** Current user, from the Better Auth session cookie. */
  @Get("me")
  @ApiOkResponse({ standardSchema: userSchema })
  me(@Req() request: AuthenticatedRequest): User {
    return userSchema.parse(request.user);
  }
}
