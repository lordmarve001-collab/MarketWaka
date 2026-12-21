FROM node:26.15.1-alpine AS base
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
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    --mount=type=cache,target=/root/.cache/pnpm \
    pnpm --filter @marketwaka/worker... run build \
    && pnpm --filter @marketwaka/worker deploy --prod --trust-lockfile --prefer-offline /pruned/worker

FROM node:26.15.1-alpine AS runtime
ENV NODE_ENV=production
RUN addgroup -S marketwaka && adduser -S marketwaka -G marketwaka
WORKDIR /app
COPY --from=builder --chown=marketwaka:marketwaka /pruned/worker/dist ./dist
COPY --from=builder --chown=marketwaka:marketwaka /pruned/worker/node_modules ./node_modules
COPY --from=builder --chown=marketwaka:marketwaka /pruned/worker/package.json ./package.json
USER marketwaka
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD ["node", "dist/healthcheck.js"]
CMD ["node", "dist/main.js"]
