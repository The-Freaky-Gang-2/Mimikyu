import { describe, expect, it } from "bun:test";
import { type ExecutionContext, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { type Auth } from "./auth";
import { AuthGuard, Public } from "./auth.guard";

const user = { id: "u1", email: "admin@mimikyu.local", name: "Admin" };

function setup(session: unknown, isPublic = false) {
  class Target {}
  const handler = () => {};
  if (isPublic) Public()(handler);
  const request: Record<string, unknown> = { headers: {} };
  const context = {
    getHandler: () => handler,
    getClass: () => Target,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  const auth = { api: { getSession: async () => session } } as unknown as Pick<Auth, "api">;
  return { guard: new AuthGuard(auth, new Reflector()), context, request };
}

describe("AuthGuard", () => {
  it("lets public routes through without a session", async () => {
    const { guard, context } = setup(null, true);
    expect(await guard.canActivate(context)).toBe(true);
  });

  it("rejects a request without a session", async () => {
    const { guard, context } = setup(null);
    const error = await guard.canActivate(context).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(UnauthorizedException);
  });

  it("attaches the session user to the request", async () => {
    const { guard, context, request } = setup({ user, session: {} });
    expect(await guard.canActivate(context)).toBe(true);
    expect(request.user).toEqual(user);
  });
});
