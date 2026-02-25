/**
 * Minimal ESM config for Prisma 7 so the CLI can parse it.
 * Use this when prisma.config.js (CJS) causes "Failed to parse syntax" errors.
 * DATABASE_URL in containers (e.g. ECS) comes from the task definition; schema.prisma
 * also has url = env("DATABASE_URL") so migrate deploy works without relying on this file.
 */
import dotenv from 'dotenv';
import { existsSync } from 'fs';
import { resolve } from 'path';

const envFile = `${process.env.NODE_ENV || 'development'}.env`;
const envPath = resolve(process.cwd(), envFile);
if (existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

export default {
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'ts-node prisma/seed.ts',
  },
  datasource: {
    url: process.env.DATABASE_URL ?? 'file:./dev.db',
  },
};
