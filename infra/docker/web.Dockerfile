FROM node:26.15.0-alpine AS base
RUN apk add --no-cache libc6-compat \
    && npm install -g pnpm@12.29.0
WORKDIR /app

FROM base AS builder
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/worker/package.json apps/worker/package.json
COPY apps/web/package.json apps/web/package.json
COPY services/ai/package.json services/ai/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/ui/package.json packages/ui/package.json
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    --mount=type=cache,target=/root/.cache/pnpm \
    pnpm install --frozen-lockfile --prefer-offline
COPY . .
RUN pnpm --filter @marketwaka/web... run build

FROM node:26.15.0-alpine AS runtime
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN apk add --no-cache libc6-compat \
    && addgroup -S marketwaka \
    && adduser -S marketwaka -G marketwaka
WORKDIR /app
COPY --from=builder --chown=marketwaka:marketwaka /app/apps/web/.next/standalone ./
COPY --from=builder --chown=marketwaka:marketwaka /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder --chown=marketwaka:marketwaka /app/apps/web/public ./apps/web/public
USER marketwaka
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "apps/web/server.js"]
