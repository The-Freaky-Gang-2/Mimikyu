# Build from the repo root: docker build -f apps/api/Dockerfile .
FROM oven/bun:1.4.4 AS prune
WORKDIR /repo
COPY . .
# Keeps only the API and the workspace packages it depends on.
RUN bunx turbo prune api --docker

FROM oven/bun:1.4.4 AS build
WORKDIR /repo
COPY --from=prune /repo/out/json/ .
RUN bun install --frozen-lockfile --ignore-scripts
COPY --from=prune /repo/out/full/ .
RUN bunx turbo run build --filter=api

# ponytail: ships dev dependencies too (the prisma CLI runs the migrations); prune them if image size matters.
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /repo
COPY --from=build /repo .
WORKDIR /repo/apps/api
EXPOSE 3000
HEALTHCHECK --interval=10s --start-period=20s CMD node -e "fetch('http://localhost:3000/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
# Migrations run at start, not at build: the database is only reachable at runtime.
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && node dist/main.js"]
