<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": true` in the root `turbo.json` or `turbo.jsonc` to opt in; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->

# Mimikyu

Bun + Turborepo monorepo. See README.md for setup and every command.

- `apps/api`: NestJS 12 (CommonJS), Prisma 7, Better Auth, Swagger. Runs on Node 24.
- `apps/backoffice`: Next.js 16 App Router, Tailwind 4, shadcn/ui (Base UI), TanStack Query, React Hook Form.
- `packages/shared`: Zod schemas shared by both apps, compiled to `dist/` (Turbo builds it before dependents).
- `packages/typescript-config`: `base.json`, `nextjs.json`, `nestjs.json`.

## Rules

- Bun only: `bun install` at the root, `bun add <pkg> --cwd <workspace>` for dependencies. Never npm, yarn or pnpm.
- Every workspace declares what it imports (isolated installs). Root `package.json` holds repo-wide tooling only.
- TypeScript 6.0.3 everywhere: the Nest CLI does not support TS 7.
- Code, identifiers and comments in English. camelCase for values and functions, PascalCase for classes, components and types, kebab-case for file names.
- Comments use JSDoc (`/** */`) on exported symbols; explain why, not what.
- Request and response contracts live in `@repo/shared` as Zod schemas. The back-office never imports Prisma types.
- Validate with Zod through Nest's Standard Schema support: `@Body({ schema })`, `@ApiOkResponse({ standardSchema })`. No class-validator DTOs.
- Every API route requires a session; mark public routes with `@Public()` from `src/auth/auth.guard.ts`.
- Environment variables are validated by T3 env: `apps/api/src/config.ts` and `apps/backoffice/env.ts`. Add new ones there and in the matching `.env.example`.
- New API resource: follow README.md § "Ajouter une ressource (CRUD)" (Prisma model → shared Zod schemas → service → controller → module → back-office page).
- After editing `prisma/schema.prisma`, run `bun run db:migrate` and commit the migration.
- Files in `apps/backoffice/components/ui/` come from the shadcn CLI: add with `bunx shadcn@latest add <name>`, edit only when needed.
- Commits follow Conventional Commits (commitlint runs in a git hook).

## Checks before calling a change done

```bash
bun run format && bun turbo run lint check-types test build && bun run knip
```

API e2e tests need `bun run services:up` first: `bun run --cwd=apps/api test:e2e`.

## NestJS 12

Newer than most training data. Docs index: https://docs.nestjs.com/llms.txt. Check first-party `@nestjs/*` packages before adding a library. Nest packages are ESM-only; this CommonJS app loads them through Node's `require(esm)`.
