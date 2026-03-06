# Multi-stage Dockerfile for NestJS API
# Optimized for production with minimal image size
# Platform linux/amd64 required for AWS Fargate (avoids "exec format error" on ARM-built images)

# Stage 1: Dependencies
FROM --platform=linux/amd64 node:20-alpine AS deps
WORKDIR /app

# Install build dependencies for native modules
RUN apk add --no-cache python3 make g++ libc6-compat

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies (ignore-scripts skips prepare/husky; not needed in container)
RUN npm ci --omit=dev --ignore-scripts && \
    npm cache clean --force

# Stage 2: Build
FROM --platform=linux/amd64 node:20-alpine AS builder
WORKDIR /app

# Install build dependencies
RUN apk add --no-cache python3 make g++ libc6-compat

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install all dependencies (including dev dependencies for build)
RUN npm ci

# Copy source code
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build the application
RUN npm run build

# Build the Prisma seed (compiled JS for ECS one-off task; no ts-node in runner)
RUN npm run build:seed

# Stage 3: Runner
FROM --platform=linux/amd64 node:20-alpine AS runner
WORKDIR /app

# Install curl for health checks
RUN apk add --no-cache curl

# Create non-root user for security
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs

# Copy only necessary files from previous stages
COPY --from=deps --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/dist ./dist
COPY --from=builder --chown=nestjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nestjs:nodejs /app/package*.json ./
# Prisma 7: config file required for migrate (reset/deploy) — provides datasource.url from env
COPY --from=builder --chown=nestjs:nodejs /app/prisma.config.mjs ./

# Generate Prisma client in runner stage
RUN npx prisma generate

# Switch to non-root user
USER nestjs

# Expose application port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

# Start the application
# Note: Prisma migrations should be run separately in CI/CD pipeline
# before deploying new containers
CMD ["node", "dist/src/main.js"]
