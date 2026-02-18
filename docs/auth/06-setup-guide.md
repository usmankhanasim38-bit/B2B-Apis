# Setup Guide

## Prerequisites

Before setting up the Tanseeq authentication system, ensure you have:

- **Node.js**: v18.x or higher
- **npm**: v9.x or higher
- **PostgreSQL**: v14 or higher
- **Docker** (optional): For containerized PostgreSQL
- **Git**: For version control

## Installation Steps

### 1. Clone Repository

```bash
git clone <repository-url>
cd tanseeq-api
```

### 2. Install Dependencies

```bash
npm install
```

This will install all required packages including:
- NestJS core and platform packages
- Authentication packages (@nestjs/jwt, @nestjs/passport, passport-jwt, passport-local)
- Authorization packages (@casl/ability, @casl/prisma)
- Database packages (Prisma, @prisma/adapter-pg)
- Security packages (bcrypt)
- Validation packages (class-validator, class-transformer)

### 3. Set Up PostgreSQL Database

#### Option A: Using Docker (Recommended for Development)

```bash
# Start PostgreSQL container
docker run --name tanseeq-postgres \
  -e POSTGRES_USER=tanseeq \
  -e POSTGRES_PASSWORD=tanseeq123 \
  -e POSTGRES_DB=tanseeq_dev \
  -p 5432:5432 \
  -d postgres:14-alpine

# Verify container is running
docker ps
```

#### Option B: Using Local PostgreSQL

```bash
# Create database
psql -U postgres
CREATE DATABASE tanseeq_dev;
CREATE USER tanseeq WITH ENCRYPTED PASSWORD 'tanseeq123';
GRANT ALL PRIVILEGES ON DATABASE tanseeq_dev TO tanseeq;
\q
```

### 4. Configure Environment Variables

#### Development Environment

Create or update `development.env`:

```env
# Server Configuration
NODE_ENV=development
PORT=8080

# Database Configuration
DATABASE_URL=postgresql://tanseeq:tanseeq123@localhost:5432/tanseeq_dev?schema=public

# JWT Configuration
JWT_SECRET=your-secret-key-change-in-production-min-32-chars
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your-refresh-secret-key-change-in-production-min-32-chars
JWT_REFRESH_EXPIRES_IN=7d

# Logging
LOG_LEVEL=debug

# Rate Limiting
THROTTLE_TTL=60
THROTTLE_LIMIT=100

# Dynamics 365 (Optional - for future integration)
DYNAMICS_URL=https://your-instance.crm.dynamics.com
DYNAMICS_CLIENT_ID=your-client-id
DYNAMICS_CLIENT_SECRET=your-client-secret
DYNAMICS_TENANT_ID=your-tenant-id
```

**Important Security Notes**:
- **JWT_SECRET**: Must be at least 32 characters, use a strong random string
- **JWT_REFRESH_SECRET**: Must be different from JWT_SECRET, also 32+ characters
- Never commit `.env` files with real secrets to version control

#### Generate Secure JWT Secrets

```bash
# Using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Using OpenSSL
openssl rand -hex 32
```

#### Staging Environment

Create `staging.env`:

```env
NODE_ENV=staging
PORT=8080
DATABASE_URL=postgresql://user:password@staging-db-host:5432/tanseeq_staging?schema=public
JWT_SECRET=<strong-secret-from-secure-storage>
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=<strong-refresh-secret-from-secure-storage>
JWT_REFRESH_EXPIRES_IN=7d
LOG_LEVEL=info
THROTTLE_TTL=60
THROTTLE_LIMIT=100
```

#### Production Environment

Create `production.env`:

```env
NODE_ENV=production
PORT=8080
DATABASE_URL=postgresql://user:password@production-db-host:5432/tanseeq_prod?schema=public&connection_limit=20&pool_timeout=30
JWT_SECRET=<strong-secret-from-secret-manager>
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=<strong-refresh-secret-from-secret-manager>
JWT_REFRESH_EXPIRES_IN=7d
LOG_LEVEL=warn
THROTTLE_TTL=60
THROTTLE_LIMIT=50
```

**Production Security Requirements**:
- Store secrets in a secret manager (AWS Secrets Manager, Azure Key Vault, HashiCorp Vault)
- Use strong, randomly generated secrets (64+ characters)
- Enable SSL for database connections
- Configure appropriate connection pool limits
- Set up proper backup and monitoring

### 5. Run Database Migrations

```bash
# Generate Prisma Client
npm run prisma:generate

# Create and apply migration
npm run prisma:migrate:dev
```

This creates all database tables:
- users
- roles
- permissions
- role_permissions
- refresh_tokens
- user_sessions
- audit_logs

**Output**:
```
Environment variables loaded from development.env
Prisma schema loaded from prisma/schema.prisma
Datasource "db": PostgreSQL database "tanseeq_dev"

Applying migration `20240115000000_add_auth_system`

The following migration(s) have been created and applied from new schema changes:

migrations/
  └─ 20240115000000_add_auth_system/
    └─ migration.sql

Your database is now in sync with your schema.

✔ Generated Prisma Client (5.x.x) to ./node_modules/@prisma/client
```

### 6. Seed Database

```bash
npm run prisma:seed
```

This creates:
- 28 permissions across 6 categories
- 7 system roles with appropriate permission assignments
- 1 super admin account
- 20 mock employee accounts

**Output**:
```
🌱 Seeding database...
✅ Created 28 permissions
✅ Created 7 roles
✅ Assigned permissions to roles
✅ Created super admin
✅ Created 20 mock employees
🌱 Seeding completed successfully!
```

### 7. Verify Database Setup

```bash
# Open Prisma Studio (visual database browser)
npm run prisma:studio
```

This opens `http://localhost:5555` where you can:
- Browse all tables
- View seeded data
- Manually edit records (development only)

**Verify**:
- ✅ 21 users (1 super admin + 20 employees)
- ✅ 7 roles
- ✅ 28 permissions
- ✅ Role-permission assignments

### 8. Start Application

#### Development Mode (with hot reload)

```bash
npm run start:dev
```

**Output**:
```
[Nest] 12345  - 01/15/2024, 10:00:00 AM     LOG [NestFactory] Starting Nest application...
[Nest] 12345  - 01/15/2024, 10:00:00 AM     LOG [InstanceLoader] AppModule dependencies initialized
[Nest] 12345  - 01/15/2024, 10:00:00 AM     LOG [InstanceLoader] AuthModule dependencies initialized
[Nest] 12345  - 01/15/2024, 10:00:00 AM     LOG [InstanceLoader] UsersModule dependencies initialized
[Nest] 12345  - 01/15/2024, 10:00:00 AM     LOG [InstanceLoader] RolesModule dependencies initialized
[Nest] 12345  - 01/15/2024, 10:00:00 AM     LOG [RoutesResolver] AuthController {/auth}
[Nest] 12345  - 01/15/2024, 10:00:00 AM     LOG [RoutesResolver] UsersController {/users}
[Nest] 12345  - 01/15/2024, 10:00:00 AM     LOG [RoutesResolver] RolesController {/roles}
[Nest] 12345  - 01/15/2024, 10:00:00 AM     LOG [NestApplication] Nest application successfully started
[Nest] 12345  - 01/15/2024, 10:00:00 AM     LOG Application is running on: http://localhost:8080
[Nest] 12345  - 01/15/2024, 10:00:00 AM     LOG Swagger documentation: http://localhost:8080/api/docs
```

#### Production Mode

```bash
# Build application
npm run build

# Start production server
npm run start:prod
```

### 9. Verify Installation

#### Test Health Endpoint

```bash
curl http://localhost:8080
```

**Expected Response**:
```json
{
  "message": "Welcome to Tanseeq API",
  "version": "1.0.0",
  "timestamp": "2024-01-15T10:00:00.000Z"
}
```

#### Test Authentication

```bash
# Login with super admin
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@tanseeq.com",
    "password": "Tanseeq@2024"
  }'
```

**Expected Response**: Access token and refresh token

#### Access Swagger Documentation

Open browser: http://localhost:8080/api/docs

You should see interactive API documentation with all endpoints.

---

## Configuration Reference

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| NODE_ENV | Yes | development | Environment (development, staging, production, test) |
| PORT | Yes | 8080 | Server port |
| DATABASE_URL | Yes | - | PostgreSQL connection string |
| JWT_SECRET | Yes | - | Access token secret (32+ chars) |
| JWT_EXPIRES_IN | Yes | 15m | Access token expiry (e.g., 15m, 1h) |
| JWT_REFRESH_SECRET | Yes | - | Refresh token secret (32+ chars) |
| JWT_REFRESH_EXPIRES_IN | Yes | 7d | Refresh token expiry (e.g., 7d, 30d) |
| LOG_LEVEL | No | info | Log level (debug, info, warn, error) |
| THROTTLE_TTL | No | 60 | Rate limit time window (seconds) |
| THROTTLE_LIMIT | No | 100 | Max requests per TTL window |

### JWT Expiry Formats

- **Seconds**: `60`, `3600`
- **Minutes**: `15m`, `30m`
- **Hours**: `1h`, `24h`
- **Days**: `7d`, `30d`

**Recommended Values**:
- Access Token: `15m` (15 minutes)
- Refresh Token: `7d` (7 days)

### Database Connection String Format

```
postgresql://[user]:[password]@[host]:[port]/[database]?[options]
```

**Common Options**:
- `schema=public` - PostgreSQL schema
- `connection_limit=10` - Max connections in pool
- `pool_timeout=30` - Connection timeout (seconds)
- `sslmode=require` - Require SSL (production)

**Example Production Connection String**:
```
postgresql://user:pass@db.example.com:5432/tanseeq?schema=public&connection_limit=20&pool_timeout=30&sslmode=require
```

---

## Prisma Commands Reference

### Schema Management

```bash
# Validate schema
npx prisma validate

# Format schema
npx prisma format

# Generate Prisma Client
npm run prisma:generate
# or
npx prisma generate
```

### Migrations

```bash
# Create migration (development)
npm run prisma:migrate:dev --name migration_name
# or
npx prisma migrate dev --name migration_name

# Apply migrations (production)
npm run prisma:migrate:deploy
# or
npx prisma migrate deploy

# Reset database (development only - DESTRUCTIVE)
npx prisma migrate reset

# Check migration status
npm run prisma:migrate:status
# or
npx prisma migrate status
```

### Database Operations

```bash
# Seed database
npm run prisma:seed
# or
npx prisma db seed

# Open Prisma Studio
npm run prisma:studio
# or
npx prisma studio

# Pull schema from database
npx prisma db pull

# Push schema to database (development only)
npx prisma db push
```

---

## Common npm Scripts

```json
{
  "scripts": {
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:debug": "nest start --debug --watch",
    "start:prod": "node dist/main",
    "build": "nest build",
    "format": "prettier --write \"src/**/*.ts\" \"test/**/*.ts\"",
    "lint": "eslint \"{src,apps,libs,test}/**/*.ts\" --fix",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:cov": "jest --coverage",
    "test:debug": "node --inspect-brk -r tsconfig-paths/register -r ts-node/register node_modules/.bin/jest --runInBand",
    "test:e2e": "jest --config ./test/jest-e2e.json",
    "prisma:generate": "prisma generate",
    "prisma:migrate:dev": "prisma migrate dev",
    "prisma:migrate:deploy": "prisma migrate deploy",
    "prisma:migrate:status": "prisma migrate status",
    "prisma:studio": "prisma studio",
    "prisma:seed": "ts-node prisma/seed.ts"
  }
}
```

---

## Troubleshooting

### Issue: Cannot connect to database

**Symptoms**:
```
Error: P1001: Can't reach database server at `localhost:5432`
```

**Solutions**:
1. Verify PostgreSQL is running:
   ```bash
   # Docker
   docker ps | grep postgres

   # Local
   pg_isready -U postgres
   ```

2. Check connection string in `.env` file
3. Verify database exists:
   ```bash
   psql -U postgres -l
   ```

4. Check firewall/network settings

---

### Issue: Prisma migration fails

**Symptoms**:
```
Error: Migration failed to apply
```

**Solutions**:
1. Check database connection
2. Verify no syntax errors in schema:
   ```bash
   npx prisma validate
   ```

3. Reset database (development only):
   ```bash
   npx prisma migrate reset
   ```

4. Check migration status:
   ```bash
   npm run prisma:migrate:status
   ```

---

### Issue: Seed script fails

**Symptoms**:
```
Error: PrismaClient needs to be constructed with valid options
```

**Solutions**:
1. Ensure migrations are applied:
   ```bash
   npm run prisma:migrate:dev
   ```

2. Check DATABASE_URL is set correctly
3. Verify Prisma Client is generated:
   ```bash
   npm run prisma:generate
   ```

4. Clear node_modules and reinstall:
   ```bash
   rm -rf node_modules
   npm install
   ```

---

### Issue: JWT token invalid

**Symptoms**:
```
401 Unauthorized
```

**Solutions**:
1. Verify JWT_SECRET matches between token generation and validation
2. Check token expiry (access tokens expire in 15 minutes)
3. Use refresh token to get new access token
4. Verify token format: `Bearer {token}`

---

### Issue: Permission denied errors

**Symptoms**:
```
403 Forbidden: Insufficient permissions
```

**Solutions**:
1. Verify user has required permission:
   ```bash
   # Check user permissions
   curl -X GET http://localhost:8080/auth/me \
     -H "Authorization: Bearer {token}"
   ```

2. Check role-permission assignments in Prisma Studio
3. Verify permission is active (`isActive: true`)
4. Re-seed database if permissions are missing:
   ```bash
   npm run prisma:seed
   ```

---

### Issue: Port already in use

**Symptoms**:
```
Error: listen EADDRINUSE: address already in use :::8080
```

**Solutions**:
1. Change PORT in `.env` file
2. Kill process using port:
   ```bash
   # macOS/Linux
   lsof -ti:8080 | xargs kill -9

   # Windows
   netstat -ano | findstr :8080
   taskkill /PID <PID> /F
   ```

3. Use different port temporarily:
   ```bash
   PORT=8081 npm run start:dev
   ```

---

### Issue: TypeScript compilation errors

**Symptoms**:
```
Error: Cannot find module '@prisma/client'
```

**Solutions**:
1. Generate Prisma Client:
   ```bash
   npm run prisma:generate
   ```

2. Clean build and rebuild:
   ```bash
   rm -rf dist
   npm run build
   ```

3. Restart TypeScript server (in VS Code: Ctrl+Shift+P → "TypeScript: Restart TS Server")

---

## Production Deployment

### Pre-Deployment Checklist

- [ ] Environment variables configured in secret manager
- [ ] Strong JWT secrets (64+ characters)
- [ ] Database backups configured
- [ ] SSL/TLS enabled for database
- [ ] Rate limiting configured appropriately
- [ ] Logging and monitoring set up
- [ ] CORS configured for frontend domains
- [ ] Migrations tested in staging
- [ ] Health check endpoint working
- [ ] Error tracking (e.g., Sentry) configured

### Deployment Steps

1. **Build Application**:
   ```bash
   npm run build
   ```

2. **Run Database Migrations**:
   ```bash
   npm run prisma:migrate:deploy
   ```

3. **Start Application**:
   ```bash
   npm run start:prod
   ```

4. **Verify Health**:
   ```bash
   curl https://api.tanseeq.com/health
   ```

### Environment-Specific Considerations

#### Staging
- Use separate database
- Mirror production configuration
- Enable detailed logging
- Test migrations before production

#### Production
- Use managed database service (AWS RDS, Azure Database, etc.)
- Enable automatic backups
- Set up database replicas for read operations
- Configure CDN for static assets
- Set up load balancer for multiple instances
- Enable HTTPS only
- Configure proper CORS
- Set up monitoring and alerting

---

## Development Tools

### VS Code Extensions (Recommended)

- **Prisma** - Syntax highlighting for Prisma schema
- **REST Client** - Test API endpoints in VS Code
- **Thunder Client** - API testing tool
- **ESLint** - Code linting
- **Prettier** - Code formatting

### Database Tools

- **Prisma Studio** - Visual database browser (built-in)
- **pgAdmin** - PostgreSQL administration tool
- **DBeaver** - Universal database tool
- **TablePlus** - Modern database client

### API Testing Tools

- **Swagger UI** - Built-in interactive API documentation
- **Postman** - API testing platform
- **Insomnia** - REST client
- **cURL** - Command-line HTTP client

---

## Next Steps

After setup is complete:

1. Read [Testing Guide](./07-testing.md) to test the authentication system
2. Read [API Endpoints](./05-api-endpoints.md) for complete API documentation
3. Read [Frontend Integration](./10-frontend-integration.md) to integrate with frontend applications
4. Review [Security Considerations](./08-security.md) for production deployment

---

## Support

For issues during setup:

1. Check [Troubleshooting](#troubleshooting) section
2. Review logs in console output
3. Check Prisma documentation: https://www.prisma.io/docs
4. Check NestJS documentation: https://docs.nestjs.com
5. Contact development team

---

## Quick Reference

### Start Development

```bash
# 1. Install dependencies
npm install

# 2. Set up environment
cp development.env.example development.env
# Edit development.env with your values

# 3. Run migrations
npm run prisma:migrate:dev

# 4. Seed database
npm run prisma:seed

# 5. Start server
npm run start:dev

# 6. Open Swagger docs
open http://localhost:8080/api/docs
```

### Daily Development

```bash
# Start server
npm run start:dev

# Run tests
npm run test

# Format code
npm run format

# Lint code
npm run lint

# Open database browser
npm run prisma:studio
```

### After Schema Changes

```bash
# 1. Create migration
npm run prisma:migrate:dev --name migration_name

# 2. Generate Prisma Client
npm run prisma:generate

# 3. Restart server (auto if using start:dev)
```
