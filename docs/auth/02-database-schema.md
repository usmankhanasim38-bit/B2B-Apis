# Database Schema

## Overview

The authentication system uses **7 database models** to manage users, roles, permissions, tokens, sessions, and audit logs. All models use **CUID** as primary keys and follow consistent naming conventions.

## Entity Relationship Diagram

```
User
├── belongsTo Role (roleId)
├── hasMany RefreshToken
├── hasMany UserSession
├── hasMany AuditLog
├── createdBy (self-referential)
└── updatedBy (self-referential)

Role
├── hasMany User
├── hasMany RolePermission
└── (system roles cannot be deleted)

Permission
├── hasMany RolePermission
└── (categorized by resource type)

RolePermission (Junction Table)
├── belongsTo Role
├── belongsTo Permission
└── conditions (optional JSON for CASL)

RefreshToken
└── belongsTo User (cascade delete)

UserSession
└── belongsTo User (cascade delete)

AuditLog
└── belongsTo User (optional, set null on delete)
```

## Models

### 1. User

Stores user account information.

```prisma
model User {
  id                String    @id @default(cuid())
  email             String    @unique
  password          String
  firstName         String
  lastName          String
  phone             String?
  employeeId        String?   @unique
  roleId            String
  role              Role      @relation(fields: [roleId], references: [id], onDelete: Restrict)
  isSuperAdmin      Boolean   @default(false)
  isActive          Boolean   @default(true)
  mustChangePassword Boolean  @default(true)
  lastLoginAt       DateTime?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
  createdById       String?
  createdBy         User?     @relation("UserCreatedBy", fields: [createdById], references: [id], onDelete: SetNull)
  usersCreated      User[]    @relation("UserCreatedBy")
  updatedById       String?
  updatedBy         User?     @relation("UserUpdatedBy", fields: [updatedById], references: [id], onDelete: SetNull)
  usersUpdated      User[]    @relation("UserUpdatedBy")
  refreshTokens     RefreshToken[]
  sessions          UserSession[]
  auditLogs         AuditLog[]

  @@index([roleId])
  @@index([employeeId])
  @@map("users")
}
```

**Key Fields**:
- `id`: CUID primary key
- `email`: Unique email address, used for login
- `password`: Bcrypt hashed password (12 salt rounds)
- `firstName`, `lastName`: User's full name
- `phone`: Optional phone number
- `employeeId`: Unique employee identifier (for HRworks integration)
- `roleId`: Foreign key to Role
- `isSuperAdmin`: Flag for super admin (bypasses all permission checks)
- `isActive`: Soft delete flag
- `mustChangePassword`: Force password change on next login
- `lastLoginAt`: Timestamp of last successful login
- `createdById`, `updatedById`: Audit trail (who created/updated this user)

**Relationships**:
- Belongs to one Role
- Has many RefreshTokens (cascade delete)
- Has many UserSessions (cascade delete)
- Has many AuditLogs (set null on delete)
- Self-referential for audit trail (createdBy, updatedBy)

**Indexes**:
- Unique on `email` (for login)
- Unique on `employeeId` (for HRworks integration)
- Index on `roleId` (for joins)

**Business Rules**:
- Email must be valid email format
- Password must be at least 8 characters with uppercase, lowercase, number, and special char
- Cannot delete user if they have created other users (set null instead)
- Cannot change role if role doesn't exist
- Super admin can only be created by another super admin

---

### 2. Role

Stores role definitions (e.g., Super Admin, Project Manager, Foreman).

```prisma
model Role {
  id          String   @id @default(cuid())
  name        String   @unique
  slug        String   @unique
  description String?
  isSystem    Boolean  @default(false)
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  users       User[]
  permissions RolePermission[]

  @@map("roles")
}
```

**Key Fields**:
- `id`: CUID primary key
- `name`: Display name (e.g., "Project Manager")
- `slug`: URL-friendly identifier (e.g., "project-manager")
- `description`: Optional description of role purpose
- `isSystem`: Flag to prevent deletion of system roles (true for default 7 roles)
- `isActive`: Soft delete flag

**Relationships**:
- Has many Users
- Has many RolePermissions (permissions assigned to this role)

**Business Rules**:
- System roles (`isSystem = true`) cannot be deleted
- Cannot delete role if users are assigned to it
- Role name and slug must be unique
- Super admin can create custom roles

**System Roles** (seeded):
1. Super Admin
2. Executive
3. Project Manager
4. Quantity Surveyor
5. Site Engineer
6. Foreman
7. Timekeeper

---

### 3. Permission

Stores available permissions in the system.

```prisma
model Permission {
  id          String   @id @default(cuid())
  resource    String
  action      String
  category    String
  description String?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  roles       RolePermission[]

  @@unique([resource, action])
  @@map("permissions")
}
```

**Key Fields**:
- `id`: CUID primary key
- `resource`: Resource type (e.g., "users", "projects", "dsd")
- `action`: Action type (e.g., "create", "read", "update", "delete")
- `category`: Grouping category (e.g., "user_management", "project_management")
- `description`: Human-readable description of permission
- `isActive`: Soft delete flag

**Relationships**:
- Has many RolePermissions (assigned to roles)

**Unique Constraint**:
- Combination of `resource` and `action` must be unique
- e.g., only one "users:create" permission

**Permission Categories**:
1. `user_management`: users.create, users.read, users.update, users.delete, users.activate
2. `role_management`: roles.create, roles.read, roles.update, roles.delete, roles.assign_permissions
3. `project_management`: projects.create, projects.read, projects.update, projects.delete, projects.assign_resources
4. `dsd_management`: dsd.create, dsd.read, dsd.update, dsd.approve, dsd.reject
5. `resource_management`: resources.assign_labour, resources.assign_plant, resources.view
6. `reporting`: reports.view_all, reports.view_own, reports.export

**Total Permissions**: 28 permissions across 6 categories

---

### 4. RolePermission (Junction Table)

Links roles to permissions with optional conditions.

```prisma
model RolePermission {
  id           String     @id @default(cuid())
  roleId       String
  role         Role       @relation(fields: [roleId], references: [id], onDelete: Cascade)
  permissionId String
  permission   Permission @relation(fields: [permissionId], references: [id], onDelete: Cascade)
  conditions   Json?
  createdAt    DateTime   @default(now())

  @@unique([roleId, permissionId])
  @@index([roleId])
  @@index([permissionId])
  @@map("role_permissions")
}
```

**Key Fields**:
- `id`: CUID primary key
- `roleId`: Foreign key to Role
- `permissionId`: Foreign key to Permission
- `conditions`: Optional JSON for conditional permissions (CASL)
- `createdAt`: When permission was assigned

**Relationships**:
- Belongs to one Role (cascade delete)
- Belongs to one Permission (cascade delete)

**Unique Constraint**:
- Combination of `roleId` and `permissionId` must be unique
- Prevents duplicate permission assignments

**Indexes**:
- Index on `roleId` (for loading role permissions)
- Index on `permissionId` (for finding which roles have permission)

**Conditions Field** (Optional):
The `conditions` JSON field supports CASL conditional permissions. Examples:

```json
// Can only update own projects
{
  "createdById": "${user.id}"
}

// Can only view active projects
{
  "isActive": true
}

// Can manage projects in specific regions
{
  "region": { "$in": ["Muscat", "Salalah"] }
}
```

Currently not used, but the schema supports it for future enhancements.

---

### 5. RefreshToken

Stores refresh tokens for token rotation.

```prisma
model RefreshToken {
  id         String    @id @default(cuid())
  token      String    @unique
  userId     String
  user       User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  deviceInfo String?
  ipAddress  String?
  isRevoked  Boolean   @default(false)
  expiresAt  DateTime
  createdAt  DateTime  @default(now())

  @@index([userId])
  @@index([token])
  @@map("refresh_tokens")
}
```

**Key Fields**:
- `id`: CUID primary key
- `token`: Unique JWT refresh token
- `userId`: Foreign key to User
- `deviceInfo`: Optional device description (e.g., "iPhone 13", "Chrome on Windows")
- `ipAddress`: IP address where token was created
- `isRevoked`: Flag to invalidate token before expiration
- `expiresAt`: Token expiration timestamp (7 days from creation)
- `createdAt`: When token was created

**Relationships**:
- Belongs to one User (cascade delete)

**Indexes**:
- Unique on `token` (for fast lookup during refresh)
- Index on `userId` (for finding user's tokens)

**Business Rules**:
- Tokens are single-use (revoked after use in token rotation)
- Expired tokens are periodically cleaned up (future: cron job)
- Can manually revoke token for logout
- Token contains userId in JWT payload for validation

---

### 6. UserSession

Tracks active user sessions for security and analytics.

```prisma
model UserSession {
  id         String    @id @default(cuid())
  userId     String
  user       User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  deviceInfo String?
  ipAddress  String?
  userAgent  String?
  startedAt  DateTime  @default(now())
  endedAt    DateTime?

  @@index([userId])
  @@map("user_sessions")
}
```

**Key Fields**:
- `id`: CUID primary key
- `userId`: Foreign key to User
- `deviceInfo`: Device description
- `ipAddress`: IP address of session
- `userAgent`: Full user agent string
- `startedAt`: Session start timestamp (login)
- `endedAt`: Session end timestamp (logout or null if active)

**Relationships**:
- Belongs to one User (cascade delete)

**Indexes**:
- Index on `userId` (for finding user's sessions)

**Business Rules**:
- New session created on login
- Session ended on logout (sets `endedAt`)
- Active sessions have `endedAt = null`
- Used for "active sessions" feature (future)
- Used for security monitoring (detect unusual login patterns)

---

### 7. AuditLog

Comprehensive audit trail for all authentication and authorization events.

```prisma
model AuditLog {
  id         String   @id @default(cuid())
  userId     String?
  user       User?    @relation(fields: [userId], references: [id], onDelete: SetNull)
  action     String
  resource   String
  resourceId String?
  metadata   Json?
  ipAddress  String?
  userAgent  String?
  createdAt  DateTime @default(now())

  @@index([userId])
  @@index([action])
  @@index([resource])
  @@map("audit_logs")
}
```

**Key Fields**:
- `id`: CUID primary key
- `userId`: Foreign key to User (optional, set null if user deleted)
- `action`: Action performed (e.g., "user.login", "user.create", "role.update")
- `resource`: Resource type (e.g., "user", "role", "permission")
- `resourceId`: ID of affected resource (e.g., user ID that was created)
- `metadata`: JSON with additional context (e.g., changed fields, error details)
- `ipAddress`: IP address where action originated
- `userAgent`: User agent string
- `createdAt`: When action occurred

**Relationships**:
- Belongs to one User (optional, set null on delete)

**Indexes**:
- Index on `userId` (for user activity reports)
- Index on `action` (for filtering by action type)
- Index on `resource` (for filtering by resource type)

**Logged Actions**:
- **Authentication**: `user.login`, `user.logout`, `user.refresh_token`, `user.login_failed`, `user.password_changed`
- **User Management**: `user.created`, `user.updated`, `user.deleted`, `user.activated`, `user.password_reset`
- **Role Management**: `role.created`, `role.updated`, `role.deleted`, `role.permissions_assigned`, `role.permission_removed`
- **Authorization**: `permission.denied` (when user tries to access forbidden resource)

**Metadata Examples**:

```json
// Login failed
{
  "email": "user@example.com",
  "reason": "invalid_password"
}

// User updated
{
  "changes": {
    "firstName": { "old": "Ahmed", "new": "Ahmad" },
    "roleId": { "old": "role123", "new": "role456" }
  }
}

// Permission denied
{
  "requiredPermission": "users.delete",
  "attemptedResource": "user123"
}
```

---

## Database Migrations

### Initial Migration

File: `prisma/migrations/YYYYMMDDHHMMSS_add_auth_system/migration.sql`

Creates all 7 tables with:
- Primary keys (CUID)
- Foreign keys with proper cascade/restrict rules
- Unique constraints
- Indexes for performance
- Default values

### Running Migrations

```bash
# Development - create and apply migration
npm run prisma:migrate:dev --name migration_name

# Production - apply existing migrations
npm run prisma:migrate:deploy

# Check migration status
npm run prisma:migrate:status
```

---

## Database Constraints

### Foreign Key Rules

| Table | Foreign Key | On Delete | Rationale |
|-------|-------------|-----------|-----------|
| User → Role | roleId | Restrict | Cannot delete role with assigned users |
| User → User (createdBy) | createdById | Set Null | Keep user if creator is deleted |
| User → User (updatedBy) | updatedById | Set Null | Keep user if updater is deleted |
| RolePermission → Role | roleId | Cascade | Delete permissions when role deleted |
| RolePermission → Permission | permissionId | Cascade | Delete assignments when permission deleted |
| RefreshToken → User | userId | Cascade | Delete tokens when user deleted |
| UserSession → User | userId | Cascade | Delete sessions when user deleted |
| AuditLog → User | userId | Set Null | Keep audit log if user deleted |

### Unique Constraints

- `User.email`: Each email can only have one account
- `User.employeeId`: Each employee ID is unique
- `Role.name`: Role names must be unique
- `Role.slug`: Role slugs must be unique
- `Permission (resource, action)`: Each resource-action pair is unique
- `RolePermission (roleId, permissionId)`: Prevent duplicate assignments
- `RefreshToken.token`: Each token is unique

### Check Constraints

Implemented via application validation (not database):
- Password strength (8+ chars, uppercase, lowercase, number, special char)
- Email format validation
- Phone format validation (optional)
- Role slug format (lowercase, hyphens only)

---

## Indexing Strategy

### Primary Indexes (Automatic)
- All `@id` fields have primary key index

### Unique Indexes (Automatic)
- All `@unique` fields have unique index

### Custom Indexes

**User Table**:
- `@@index([roleId])`: Fast role-based queries
- `@@index([employeeId])`: Fast employee lookup

**RolePermission Table**:
- `@@index([roleId])`: Fast permission loading for role
- `@@index([permissionId])`: Fast role lookup for permission

**RefreshToken Table**:
- `@@index([userId])`: Fast user token queries
- `@@index([token])`: Fast token validation

**UserSession Table**:
- `@@index([userId])`: Fast session queries per user

**AuditLog Table**:
- `@@index([userId])`: Fast user activity queries
- `@@index([action])`: Fast filtering by action type
- `@@index([resource])`: Fast filtering by resource type

---

## Data Types

### String Fields
- **CUID**: Used for all IDs (`id` fields)
- **Text**: Used for most string fields (email, names, descriptions)
- **Hashed**: Bcrypt hash for passwords

### Boolean Fields
- Default values set via `@default(false)` or `@default(true)`
- Used for flags: `isSuperAdmin`, `isActive`, `isSystem`, `mustChangePassword`, `isRevoked`

### DateTime Fields
- **@default(now())**: Automatic timestamp on creation
- **@updatedAt**: Automatic timestamp on updates (Prisma)
- **Nullable**: For optional timestamps (lastLoginAt, endedAt)

### JSON Fields
- `RolePermission.conditions`: Optional CASL conditions
- `AuditLog.metadata`: Flexible metadata storage

---

## Query Patterns

### User with Role and Permissions

```typescript
const user = await prisma.user.findUnique({
  where: { email: 'user@example.com' },
  include: {
    role: {
      include: {
        permissions: {
          include: {
            permission: true
          }
        }
      }
    }
  }
});
```

### User's Active Sessions

```typescript
const activeSessions = await prisma.userSession.findMany({
  where: {
    userId: user.id,
    endedAt: null
  },
  orderBy: {
    startedAt: 'desc'
  }
});
```

### Recent Audit Logs

```typescript
const recentLogs = await prisma.auditLog.findMany({
  where: {
    userId: user.id,
    createdAt: {
      gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
    }
  },
  orderBy: {
    createdAt: 'desc'
  },
  take: 100
});
```

### Valid Refresh Token

```typescript
const refreshToken = await prisma.refreshToken.findFirst({
  where: {
    token: tokenString,
    isRevoked: false,
    expiresAt: {
      gt: new Date()
    }
  },
  include: {
    user: {
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: true
              }
            }
          }
        }
      }
    }
  }
});
```

---

## Performance Considerations

### Query Optimization
- Use `select` to load only needed fields
- Use `include` judiciously (avoid N+1 queries)
- Use pagination (`skip` and `take`) for large datasets
- Use `where` filters to reduce dataset size

### Index Usage
- Queries on indexed fields are fast
- Composite indexes planned for future (e.g., `[userId, createdAt]` for audit logs)
- Consider adding indexes if queries are slow (check with `EXPLAIN`)

### Connection Pooling
- Prisma manages connection pool automatically
- Configure pool size in `DATABASE_URL`: `?connection_limit=10`

### Batch Operations
- Use `createMany` for bulk inserts (e.g., seeding)
- Use transactions for related operations

---

## Maintenance Tasks

### Cleanup Old Refresh Tokens (Future)

```typescript
// Run daily via cron job
await prisma.refreshToken.deleteMany({
  where: {
    OR: [
      { isRevoked: true },
      { expiresAt: { lt: new Date() } }
    ]
  }
});
```

### Archive Old Audit Logs (Future)

```typescript
// Archive logs older than 1 year
await prisma.auditLog.deleteMany({
  where: {
    createdAt: {
      lt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)
    }
  }
});
```

### Session Cleanup (Future)

```typescript
// End inactive sessions (no activity for 30 days)
await prisma.userSession.updateMany({
  where: {
    endedAt: null,
    startedAt: {
      lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    }
  },
  data: {
    endedAt: new Date()
  }
});
```

---

## Database Tools

### Prisma Studio
Visual database browser:

```bash
npm run prisma:studio
```

Opens at `http://localhost:5555`

### Database Introspection
Generate Prisma schema from existing database:

```bash
npx prisma db pull
```

### Schema Validation
Validate schema without applying:

```bash
npx prisma validate
```

### Generate Prisma Client
Regenerate TypeScript client after schema changes:

```bash
npx prisma generate
```

---

## Backup & Recovery

### Database Backup

```bash
# PostgreSQL backup
pg_dump -U username -d database_name > backup.sql

# With Docker
docker exec postgres_container pg_dump -U username database_name > backup.sql
```

### Database Restore

```bash
# PostgreSQL restore
psql -U username -d database_name < backup.sql

# With Docker
docker exec -i postgres_container psql -U username database_name < backup.sql
```

### Prisma Backup
Schema and migrations are version-controlled in Git:
- `prisma/schema.prisma`
- `prisma/migrations/`

---

## Database Best Practices

1. **Always use migrations**: Never manually alter database schema
2. **Test migrations**: Test in development before applying to production
3. **Backup before migration**: Always backup production database before migrating
4. **Use transactions**: For operations that must succeed or fail together
5. **Avoid N+1 queries**: Use Prisma's `include` and `select` to load relations in single query
6. **Index wisely**: Add indexes for frequently queried fields
7. **Monitor performance**: Use Prisma's query logging to identify slow queries
8. **Clean up**: Periodically remove expired tokens and old logs
9. **Secure credentials**: Never commit `.env` files with production credentials
10. **Connection limits**: Configure appropriate connection pool size for your load
