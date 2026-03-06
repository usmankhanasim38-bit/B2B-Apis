/**
 * Prisma 7 config (ESM). Connection URL lives here; see https://pris.ly/d/config-datasource
 * DATABASE_URL in containers (e.g. ECS) comes from the task definition.
 */
import dotenv from 'dotenv';
import { existsSync } from 'fs';
import { resolve } from 'path';

const envFile = `${process.env.NODE_ENV || 'development'}.env`;
const envPath = resolve(process.cwd(), envFile);
if (existsSync(envPath)) {
  dotenv.config({ path: envPath });
} else {
  dotenv.config(); // fallback to .env
}

export default {
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'node dist/prisma/seed.js',
  },
  datasource: {
    url: process.env.DATABASE_URL ?? 'file:./dev.db',
  },
};
