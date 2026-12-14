import {
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { fromNodeHeaders } from "better-auth/node";
import type { Request } from "express";
import type { Auth } from "./auth";

export const AUTH = Symbol("AUTH");

/** Marks a route as reachable without a session. */
export const Public = Reflector.createDecorator<boolean>({ transform: () => true });

export type AuthenticatedRequest = Request & {
  user: NonNullable<Awaited<ReturnType<Auth["api"]["getSession"]>>>["user"];
};

/** Global guard: every route needs a Better Auth session unless it is marked `@Public()`. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(AUTH) private readonly auth: Pick<Auth, "api">,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride(Public, [context.getHandler(), context.getClass()])) {
      return true;
    }
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const session = await this.auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
    if (!session) throw new UnauthorizedException();
    request.user = session.user;
    return true;
  }
}
