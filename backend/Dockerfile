FROM oven/bun:1.5-alpine AS base
WORKDIR /app

# --- Dependencies ---
FROM base AS install
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# --- Build: tsc (decorator metadata) -> bun compile -> two standalone binaries ---
FROM base AS build
COPY --from=install /app/node_modules ./node_modules
COPY . .
RUN bun run build:bin

# --- Migrations + seed (one-shot job, needs the Prisma CLI, so it keeps node_modules) ---
FROM base AS migrate
COPY --from=install /app/node_modules ./node_modules
COPY package.json prisma.config.ts ./
COPY src/prisma ./src/prisma
COPY migrations ./migrations
COPY --from=build /app/bin/seed ./bin/seed
CMD ["sh", "-c", "bun run migrate && ./bin/seed"]

# --- Production: just the binary, no node_modules, no bun ---
FROM alpine:3 AS release
RUN apk add --no-cache libstdc++ libgcc
WORKDIR /app
COPY --from=build /app/bin/chesscast-api ./chesscast-api
EXPOSE 3000
CMD ["./chesscast-api"]
