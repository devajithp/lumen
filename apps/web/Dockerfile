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
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json ./apps/web/
RUN pnpm install --prod --ignore-scripts --frozen-lockfile --filter ./apps/web... && rm -rf /root/.cache
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static ./apps/web/.next/static
COPY apps/web/package.json ./apps/web/
WORKDIR /app/apps/web
USER node
CMD ["node", "server.js"]