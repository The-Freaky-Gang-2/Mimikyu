# Build from the repo root:
# docker build -f apps/backoffice/Dockerfile --build-arg NEXT_PUBLIC_API_URL=https://api.example.com .
FROM oven/bun:1.4.4 AS prune
WORKDIR /repo
COPY . .
RUN bunx turbo prune backoffice --docker

FROM oven/bun:1.4.4 AS build
WORKDIR /repo
COPY --from=prune /repo/out/json/ .
RUN bun install --frozen-lockfile --ignore-scripts
COPY --from=prune /repo/out/full/ .
# Inlined into the client bundle at build time.
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN bunx turbo run build --filter=backoffice

FROM node:24-slim
ENV NODE_ENV=production PORT=3001 HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build /repo/apps/backoffice/.next/standalone ./
COPY --from=build /repo/apps/backoffice/.next/static ./apps/backoffice/.next/static
EXPOSE 3001
CMD ["node", "apps/backoffice/server.js"]
