# Tanseeq API - Backend Documentation

NestJS backend service for the Tanseeq application, deployed to AWS ECS Fargate.

## 📋 Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Local Development](#local-development)
- [Docker](#docker)
- [CI/CD Pipeline](#cicd-pipeline)
- [Environment Configuration](#environment-configuration)
- [Database Migrations](#database-migrations)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

## 🎯 Overview

The Tanseeq API is a RESTful backend service built with NestJS, PostgreSQL, and Prisma ORM. It runs as a containerized application on AWS ECS Fargate, fronted by an Application Load Balancer.

### Key Features

- **Authentication & Authorization** with JWT and CASL
- **Database ORM** with Prisma
- **API Documentation** with Swagger/OpenAPI
- **Structured Logging** with Pino
- **Health Checks** for container orchestration
- **Rate Limiting** with @nestjs/throttler
- **Automated Testing** with Jest

## 🛠️ Technology Stack

- **Framework:** NestJS 11.x
- **Runtime:** Node.js 20.x
- **Database:** PostgreSQL 16.x
- **ORM:** Prisma 7.x
- **Authentication:** Passport.js + JWT
- **Testing:** Jest
- **Containerization:** Docker
- **Orchestration:** AWS ECS Fargate

## 📁 Project Structure

```
tanseeq-api/
├── src/
│   ├── main.ts              # Application entry point
│   ├── app.module.ts        # Root module
│   ├── health/              # Health check endpoint
│   └── [feature-modules]/   # Feature modules
├── prisma/
│   ├── schema.prisma        # Database schema
│   ├── migrations/          # Database migrations
│   └── seed.ts              # Database seeding
├── test/                    # E2E tests
├── Dockerfile               # Multi-stage Docker build
├── .dockerignore            # Docker build exclusions
├── docker-compose.yml       # Local PostgreSQL setup
├── .github/
│   └── workflows/
│       └── deploy.yml       # CI/CD pipeline
└── package.json             # Dependencies and scripts
```

## 💻 Local Development

### Prerequisites

- Node.js 20.x
- Docker & Docker Compose (for local PostgreSQL)
- npm or yarn

### Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start local PostgreSQL:**
   ```bash
   npm run docker:up
   ```

3. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your local configuration
   ```

4. **Generate Prisma client:**
   ```bash
   npm run prisma:generate
   ```

5. **Run database migrations:**
   ```bash
   npm run prisma:migrate:dev
   ```

6. **Start development server:**
   ```bash
   npm run start:dev
   ```

   The API will be available at `http://localhost:3000`

### Available Scripts

```bash
# Development
npm run start:dev          # Start with hot reload
npm run start:debug        # Start with debugger

# Building
npm run build              # Compile TypeScript

# Testing
npm run test               # Run unit tests
npm run test:watch         # Run tests in watch mode
npm run test:cov           # Run tests with coverage
npm run test:e2e           # Run end-to-end tests

# Database
npm run prisma:generate    # Generate Prisma client
npm run prisma:migrate:dev # Create and apply migration
npm run prisma:studio      # Open Prisma Studio GUI
npm run prisma:seed        # Seed database with test data

# Code Quality
npm run lint               # Lint code
npm run format             # Format code with Prettier

# Docker
npm run docker:up          # Start PostgreSQL container
npm run docker:down        # Stop PostgreSQL container
```

## 🐳 Docker

### Building the Image

```bash
docker build -t tanseeq-api:latest .
```

### Running Locally

```bash
docker run -p 3000:3000 \
  -e DATABASE_URL="postgresql://user:pass@host:5432/db" \
  -e NODE_ENV="production" \
  tanseeq-api:latest
```

### Multi-Stage Build

The Dockerfile uses a multi-stage build to optimize image size:

1. **deps stage:** Install production dependencies
2. **builder stage:** Build the application
3. **runner stage:** Create minimal runtime image (~200MB)

## 🚀 CI/CD Pipeline

### GitHub Actions Workflow

Location: `.github/workflows/deploy.yml`

### Branch → Environment Mapping

| Branch | Environment | Triggers On |
|--------|-------------|-------------|
| `dev`  | —           | CI only (lint, test, build — no deployment) |
| `uat`  | uat         | Push to uat → deploy to UAT |
| `prod` | prod        | Push to prod → deploy to prod (⚠️ infra must exist) |

### Pipeline Stages

1. **Setup** - Determine target environment from branch
2. **Build** - Compile, test, and build Docker image
3. **Migrate** - Run Prisma migrations on target database
4. **Deploy** - Update ECS service with new image
5. **Notify** - Report deployment status

### Required GitHub Secrets

Configure these secrets in your GitHub repository settings:

```
AWS_ACCESS_KEY_ID          # AWS access key for deployment
AWS_SECRET_ACCESS_KEY      # AWS secret key for deployment
```

**Note:** The pipeline automatically retrieves database credentials from AWS Secrets Manager.

### Pipeline Execution Flow

```
┌─────────────────────────────────────────────────────────┐
│                    Push to Branch                       │
└───────────────────────┬─────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│  Step 1: Determine Environment (uat or prod only)      │
└───────────────────────┬─────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│  Step 2: Build & Test                                   │
│  - Install dependencies                                 │
│  - Run linter                                           │
│  - Run tests                                            │
│  - Build Docker image                                   │
│  - Scan for vulnerabilities                             │
│  - Push to ECR                                          │
└───────────────────────┬─────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│  Step 3: Database Migration                             │
│  - Get DB credentials from Secrets Manager              │
│  - Run prisma migrate deploy                            │
└───────────────────────┬─────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│  Step 4: Deploy to ECS                                  │
│  - Update task definition with new image                │
│  - Update ECS service                                   │
│  - Wait for service to stabilize                        │
└───────────────────────┬─────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│  Step 5: Notify Results                                 │
└─────────────────────────────────────────────────────────┘
```

### Triggering Deployment

**Automatic:**
- Push to `uat` → deploys to UAT.
- Push to `prod` → deploys to prod.
- Push to `dev` → runs CI only (lint, test, build); no deployment.

**Manual:**
1. Go to GitHub Actions tab
2. Select "Deploy Backend to AWS ECS"
3. Click "Run workflow"
4. Choose environment (uat or prod)

## ⚙️ Environment Configuration

### Environment Variables

The application uses environment variables for configuration:

| Variable           | Description                    | Example                          |
|--------------------|--------------------------------|----------------------------------|
| `NODE_ENV`         | Environment mode               | `development`, `production`      |
| `PORT`             | Application port               | `3000`                           |
| `DATABASE_URL`     | PostgreSQL connection string   | `postgresql://user:pass@host/db` |
| `JWT_SECRET`       | Secret for JWT signing         | (generated securely)             |
| `AWS_REGION`       | AWS region                     | `eu-north-1`                     |

### Environment-Specific Configuration

**Development (local):**
- Uses `docker-compose.yml` for PostgreSQL
- Environment from `.env` file
- Debug logging enabled

**UAT/Prod (AWS):**
- Database credentials from AWS Secrets Manager
- Environment variables from ECS task definition
- Secrets injected at runtime (not in image)

### Adding New Environment Variables

1. **For local development:** Add to `.env`

2. **For AWS deployment:**
   
   **Non-sensitive:**
   ```hcl
   # In tanseeq-infra/envs/{env}/main.tf
   module "ecs" {
     environment_variables = {
       NEW_VAR = "value"
     }
   }
   ```

   **Sensitive (secrets):**
   ```bash
   # Store in SSM Parameter Store
   aws ssm put-parameter \
     --name "/tanseeq/dev/MY_SECRET" \
     --value "secret-value" \
     --type "SecureString"
   ```

   Then update ECS module to reference it.

## 🗄️ Database Migrations

### Creating Migrations

```bash
# Create a new migration
npm run prisma:migrate:dev

# This will:
# 1. Generate SQL migration files
# 2. Apply migration to local database
# 3. Regenerate Prisma client
```

### Applying Migrations

**Locally:**
```bash
npm run prisma:migrate:dev
```

**On AWS (automatic during deployment):**
Migrations run automatically in the CI/CD pipeline before deploying new containers.

**Manual migration on AWS:**
```bash
# Get database URL from Secrets Manager
aws secretsmanager get-secret-value \
  --secret-id tanseeq-rds-master-password-dev \
  --query SecretString --output text

# Run migration
DATABASE_URL="postgresql://..." npx prisma migrate deploy
```

### Migration Best Practices

1. **Test locally first** before pushing
2. **Review generated SQL** in `prisma/migrations/`
3. **Avoid breaking changes** (add new columns as nullable first)
4. **Backup production database** before major migrations
5. **Use transactions** (Prisma does this automatically)

## 🌐 Deployment

### Dev branch (CI only — no deployment)

Push to `dev` runs the CI workflow (lint, test, build) only. The backend API is not deployed for dev; use local Docker Compose for development.

```bash
git checkout dev
git pull
# Make your changes
git add .
git commit -m "feat: your feature"
git push origin dev  # Triggers CI only
```

### Deploying to UAT

```bash
git checkout uat
git merge dev  # Or cherry-pick specific commits
git push origin uat
```

### Deploying to Prod (When Ready)

⚠️ **Prerequisites:**
- Production infrastructure must be created (see `tanseeq-infra/README.md`)
- `prod` branch protection rules should be enabled

```bash
git checkout prod
git merge uat  # Only after UAT approval
git push origin prod
```

### Deployment Verification

After deployment completes (UAT or prod):

1. **Check ECS service:**
   ```bash
   aws ecs describe-services \
     --cluster tanseeq-cluster-uat \
     --services tanseeq-api-uat
   # Or for prod: tanseeq-cluster-prod / tanseeq-api-prod
   ```

2. **Check health endpoint:**
   ```bash
   curl http://ALB_DNS_NAME/health
   ```

3. **View logs:**
   ```bash
   aws logs tail /ecs/tanseeq-api-uat --follow
   # Or for prod: /ecs/tanseeq-api-prod
   ```

## 🔧 Troubleshooting

### Issue: Container fails health checks

**Symptoms:** ECS tasks start but immediately get terminated.

**Solution:**
1. Check CloudWatch Logs: `/ecs/tanseeq-api-{env}`
2. Verify database connectivity
3. Ensure `/health` endpoint responds with 200

### Issue: Database migration fails

**Symptoms:** Pipeline fails at migration step.

**Solution:**
1. Check migration SQL for errors
2. Verify database credentials in Secrets Manager
3. Ensure database is accessible from GitHub Actions
4. Run migration manually with verbose logging:
   ```bash
   DATABASE_URL="..." npx prisma migrate deploy --debug
   ```

### Issue: ECR push fails

**Symptoms:** "denied: Your authorization token has expired"

**Solution:**
1. Verify AWS credentials in GitHub Secrets
2. Check IAM permissions for ECR push
3. Re-run workflow

### Issue: ECS service won't stabilize

**Symptoms:** Deployment takes forever or fails.

**Solution:**
1. Check ECS task stopped reason
2. Review security group rules
3. Verify target group health checks
4. Check container logs

### Viewing Logs

**CloudWatch Logs:**
```bash
aws logs tail /ecs/tanseeq-api-dev --follow
```

**ECS Task Logs (via AWS Console):**
1. Go to ECS → Clusters → tanseeq-cluster-dev
2. Click on Tasks
3. Click on a task ID
4. View "Logs" tab

## 📚 API Documentation

### Swagger/OpenAPI

Access interactive API documentation:

- **Dev:** `http://ALB_DNS_NAME/api`
- **UAT:** `http://ALB_DNS_NAME/api`
- **Prod:** `http://ALB_DNS_NAME/api`

### Health Check Endpoint

```bash
GET /health

Response:
{
  "status": "ok",
  "info": {
    "database": { "status": "up" }
  }
}
```

## 🔐 Security

- **No secrets in code** - All secrets in AWS Secrets Manager/SSM
- **Non-root container user** - Docker runs as user `nestjs` (UID 1001)
- **Private subnets** - ECS tasks have no direct internet access
- **Security groups** - Only ALB can reach ECS tasks
- **Rate limiting** - Prevents brute force attacks
- **JWT authentication** - Secure token-based auth

## 🎯 Adding Production Environment

When production infrastructure is created:

1. **Ensure `prod` branch exists:**
   ```bash
   git checkout -b prod
   git push origin prod
   ```

2. **Set up branch protection rules** in GitHub for `prod` (and optionally `uat`)

3. **Deploy infrastructure** (see `tanseeq-infra/README.md`)

4. **First production deployment:**
   ```bash
   git checkout prod
   git merge uat
   git push origin prod  # Triggers production deployment
   ```

## 📞 Support

- **Infrastructure Issues:** See `tanseeq-infra/README.md`
- **CI/CD Issues:** Check GitHub Actions logs
- **Runtime Issues:** Check CloudWatch Logs
- **Database Issues:** Check RDS console and Prisma logs

---

**Last Updated:** February 2026  
**Node Version:** 20.x  
**NestJS Version:** 11.x
