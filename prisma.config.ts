// Prisma 7: connection URL lives in config only (not in schema). See https://pris.ly/d/config-datasource
import * as dotenv from 'dotenv';
import { existsSync } from 'fs';
import { resolve } from 'path';
import { defineConfig } from 'prisma/config';

// Load env file so DATABASE_URL is available locally (e.g. prisma generate, migrate dev)
const envFile = `${process.env.NODE_ENV || 'development'}.env`;
const envPath = resolve(process.cwd(), envFile);
if (existsSync(envPath)) {
  dotenv.config({ path: envPath });
} else {
  dotenv.config(); // fallback to .env
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'ts-node prisma/seed.ts',
  },
  // Use process.env so prisma generate works without DATABASE_URL; migrate deploy gets URL from ECS
  datasource: {
    url: process.env.DATABASE_URL ?? 'file:./dev.db',
  },
});
