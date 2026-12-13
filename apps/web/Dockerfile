FROM node:22-slim as build
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json ./apps/web/
RUN pnpm install --frozen-lockfile --filter ./apps/web...
COPY apps/web/tsconfig.json ./apps/web/
COPY apps/web/src ./apps/web/src
COPY apps/web/next.config.ts ./apps/web/
RUN pnpm --filter ./apps/web... build

FROM node:22-slim
WORKDIR /app
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static ./apps/web/.next/static
WORKDIR /app/apps/web
ENV HOSTNAME=0.0.0.0
USER node
CMD ["node", "server.js"]