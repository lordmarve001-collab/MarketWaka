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
# Placeholder URL so `prisma generate` can validate the schema datasource
# during the build; the real DATABASE_URL is injected at runtime.
ENV DATABASE_URL=postgresql://marketwaka:marketwaka@postgres:5432/marketwaka
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    --mount=type=cache,target=/root/.cache/pnpm \
    pnpm --filter @marketwaka/api... run build \
    && pnpm --filter @marketwaka/api deploy --prod --trust-lockfile --prefer-offline /pruned/api \
    && CLIENT_SRC=$(find /app/node_modules/.pnpm -maxdepth 4 -type d -path "*@prisma+client*/node_modules/.prisma/client" | head -n 1) \
    && CLIENT_DEST_DIR=$(find /pruned/api/node_modules/.pnpm -maxdepth 2 -type d -name node_modules -path "*@prisma+client*" | head -n 1) \
    && test -n "$CLIENT_SRC" && test -n "$CLIENT_DEST_DIR" \
    && mkdir -p "$CLIENT_DEST_DIR/.prisma" \
    && rm -rf "$CLIENT_DEST_DIR/.prisma/client" \
    && cp -r "$CLIENT_SRC" "$CLIENT_DEST_DIR/.prisma/client"

FROM node:26.15.1-alpine AS runtime
ENV NODE_ENV=production
RUN addgroup -S marketwaka && adduser -S marketwaka -G marketwaka
WORKDIR /app
COPY --from=builder --chown=marketwaka:marketwaka /pruned/api/dist ./dist
COPY --from=builder --chown=marketwaka:marketwaka /pruned/api/node_modules ./node_modules
COPY --from=builder --chown=marketwaka:marketwaka /pruned/api/package.json ./package.json
USER marketwaka
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:4000/health || exit 1
CMD ["node", "dist/main.js"]
