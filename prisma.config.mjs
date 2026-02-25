/**
 * Minimal ESM config for Prisma 7 so the CLI can parse it.
 * Use this when prisma.config.js (CJS) causes "Failed to parse syntax" errors.
 */
import dotenv from 'dotenv';

const envFile = `${process.env.NODE_ENV || 'development'}.env`;
dotenv.config({ path: envFile });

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
