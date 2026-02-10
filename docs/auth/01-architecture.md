# Architecture Overview

## System Design

The Tanseeq authentication and authorization system is built using a modular architecture following NestJS best practices. The system is designed to support two frontend applications (admin panel and mobile app) with flexible role-based access control.

## Design Principles

### 1. Separation of Concerns
Each module has a single, well-defined responsibility:
- **Auth Module**: Handles authentication (login, logout, token management)
- **Users Module**: Manages user CRUD operations
- **Roles Module**: Manages roles and permission assignments
- **Permissions Module**: Provides permission listing and details
- **CASL Module**: Creates authorization abilities from user permissions
- **Audit Module**: Logs all critical actions

### 2. Security by Default
- Global JWT guard protects all routes by default
- Permission guard provides fine-grained access control
- Password strength validation enforced
- Token rotation on refresh for enhanced security
- Audit logging for accountability

### 3. Flexibility
- Dynamic role and permission system
- Super admin can create custom roles
- Permissions can be assigned/removed from roles at runtime
- Optional conditional permissions for resource-level access control

### 4. Scalability
- Stateless JWT authentication
- Refresh token stored in database for revocation
- Session tracking for analytics and security
- Efficient database queries with proper indexing

## Module Structure

```
src/
├── auth/                       # Authentication Module
│   ├── decorators/            # Custom decorators
│   │   ├── current-user.decorator.ts
│   │   ├── public.decorator.ts
│   │   └── require-permissions.decorator.ts
│   ├── dto/                   # Data Transfer Objects
│   │   ├── auth-response.dto.ts
│   │   ├── change-password.dto.ts
│   │   ├── login.dto.ts
│   │   └── refresh-token.dto.ts
│   ├── guards/                # Route guards
│   │   ├── jwt-auth.guard.ts
│   │   └── permissions.guard.ts
│   ├── strategies/            # Passport strategies
│   │   ├── jwt.strategy.ts
│   │   └── local.strategy.ts
│   ├── auth.controller.ts     # Auth endpoints
│   ├── auth.module.ts         # Module definition
│   ├── auth.service.ts        # Auth business logic
│   ├── password.service.ts    # Password hashing & validation
│   └── token.service.ts       # JWT token management
│
├── users/                      # User Management Module
│   ├── dto/
│   │   ├── create-user.dto.ts
│   │   ├── update-user.dto.ts
│   │   ├── user-query.dto.ts
│   │   ├── user-response.dto.ts
│   │   └── user-list-response.dto.ts
│   ├── users.controller.ts
│   ├── users.module.ts
│   └── users.service.ts
│
├── roles/                      # Role Management Module
│   ├── dto/
│   │   ├── create-role.dto.ts
│   │   ├── update-role.dto.ts
│   │   ├── role-response.dto.ts
│   │   └── assign-permissions.dto.ts
│   ├── roles.controller.ts
│   ├── roles.module.ts
│   └── roles.service.ts
│
├── permissions/                # Permission Module
│   ├── dto/
│   │   ├── permission-response.dto.ts
│   │   └── permission-query.dto.ts
│   ├── permissions.controller.ts
│   ├── permissions.module.ts
│   └── permissions.service.ts
│
├── casl/                       # Authorization Module
│   ├── types/
│   │   ├── ability.types.ts
│   │   └── subjects.types.ts
│   ├── casl-ability.factory.ts
│   └── casl.module.ts
│
└── audit/                      # Audit Logging Module
    ├── dto/
    │   ├── audit-log-response.dto.ts
    │   └── audit-log-query.dto.ts
    ├── audit.controller.ts
    ├── audit.module.ts
    └── audit.service.ts
```

## Technology Stack

### Core Framework
- **NestJS**: Progressive Node.js framework for building efficient server-side applications
- **TypeScript**: Strongly typed programming language for better developer experience

### Authentication & Authorization
- **@nestjs/jwt**: JWT implementation for NestJS
- **@nestjs/passport**: Passport.js integration for NestJS
- **passport-jwt**: Passport strategy for JWT authentication
- **passport-local**: Passport strategy for username/password authentication
- **@casl/ability**: Isomorphic authorization library
- **@casl/prisma**: CASL integration with Prisma for field-level authorization
- **bcrypt**: Password hashing library (12 salt rounds)

### Database
- **Prisma**: Next-generation ORM for Node.js and TypeScript
- **@prisma/adapter-pg**: PostgreSQL adapter for Prisma
- **PostgreSQL**: Relational database (via Prisma)

### Validation & Documentation
- **class-validator**: Decorator-based validation for DTOs
- **class-transformer**: Transform plain objects to class instances
- **@nestjs/swagger**: OpenAPI/Swagger documentation

## Request Flow

### Authentication Flow

```
1. User sends credentials to POST /auth/login
   ↓
2. LocalStrategy validates credentials
   ↓
3. AuthService verifies user and password
   ↓
4. TokenService generates access token (15 min) and refresh token (7 days)
   ↓
5. Refresh token stored in database
   ↓
6. AuditService logs login event
   ↓
7. Response with tokens and user profile
```

### Protected Route Flow

```
1. User sends request with JWT Bearer token
   ↓
2. JwtAuthGuard extracts token from header
   ↓
3. JwtStrategy validates token and loads user with permissions
   ↓
4. PermissionsGuard checks required permissions via CASL
   ↓
5. CaslAbilityFactory creates ability from user's role permissions
   ↓
6. If authorized, request proceeds to controller
   ↓
7. AuditService logs action (if critical)
   ↓
8. Response sent to user
```

### Token Refresh Flow

```
1. User sends refresh token to POST /auth/refresh
   ↓
2. TokenService validates refresh token from database
   ↓
3. Check if token is not revoked and not expired
   ↓
4. Generate new access token and new refresh token
   ↓
5. Revoke old refresh token in database
   ↓
6. Store new refresh token in database
   ↓
7. Response with new tokens
```

## Guard System

### Global JWT Guard
Applied globally via `APP_GUARD` provider in `AuthModule`:

```typescript
{
  provide: APP_GUARD,
  useClass: JwtAuthGuard,
}
```

All routes are protected by default. Use `@Public()` decorator to skip authentication:

```typescript
@Public()
@Post('login')
async login(@Body() loginDto: LoginDto) {
  // ...
}
```

### Permission Guard
Applied selectively using `@UseGuards()` and `@RequirePermissions()`:

```typescript
@UseGuards(PermissionsGuard)
@RequirePermissions({ resource: 'users', action: 'create' })
@Post()
async create(@Body() dto: CreateUserDto) {
  // ...
}
```

## Design Decisions

### 1. Single API for Two Apps
**Decision**: Use one API endpoint for both admin panel and mobile app, with role-based access control.

**Rationale**:
- Simpler to maintain
- No code duplication
- Same security model
- Flexible permission system handles different access patterns
- Reduces infrastructure complexity

**Alternative Considered**: Separate APIs for web and mobile
**Rejected Because**: Increases maintenance burden, duplicate security logic, inconsistent data models

### 2. JWT with Refresh Tokens
**Decision**: Use short-lived access tokens (15 min) with long-lived refresh tokens (7 days) stored in database.

**Rationale**:
- Balance between security and user experience
- Access tokens are stateless for performance
- Refresh tokens can be revoked immediately
- Shorter access token lifespan reduces risk of token theft

**Alternative Considered**: Long-lived access tokens only
**Rejected Because**: Cannot revoke access tokens, higher security risk

### 3. CASL for Authorization
**Decision**: Use CASL library for fine-grained authorization instead of simple role checks.

**Rationale**:
- Extremely flexible - supports field-level and resource-level permissions
- Dynamic - permissions can be changed at runtime
- Supports conditional permissions (e.g., "can update own resources")
- Type-safe with TypeScript
- Well-maintained library with good documentation

**Alternative Considered**: Simple role-based checks in code
**Rejected Because**: Not flexible enough for future requirements, hard to maintain

### 4. Soft Delete Pattern
**Decision**: Use `isActive` flag for users, roles, and permissions instead of hard delete.

**Rationale**:
- Preserves audit trail
- Can reactivate accounts if needed
- Maintains referential integrity
- Prevents accidental data loss

**Alternative Considered**: Hard delete with cascade
**Rejected Because**: Loses historical data, breaks audit logs

### 5. Permission Storage in Database
**Decision**: Store permissions in database with assignments to roles, rather than hardcoded in code.

**Rationale**:
- Allows super admin to create custom roles and assign permissions via UI
- No code changes needed to adjust permissions
- Easier to audit who has what permissions
- Supports dynamic permission systems

**Alternative Considered**: Hardcoded role permissions in code
**Rejected Because**: Requires code deployment for permission changes, less flexible

### 6. Bcrypt for Password Hashing
**Decision**: Use bcrypt with 12 salt rounds for password hashing.

**Rationale**:
- Industry standard for password hashing
- Adaptive - can increase rounds as hardware improves
- Built-in salt generation
- Resistant to rainbow table attacks
- 12 rounds provides good balance of security and performance

**Alternative Considered**: Argon2
**Rejected Because**: Bcrypt is more widely supported and understood by team

### 7. Token Rotation on Refresh
**Decision**: Generate new refresh token on each refresh request and revoke the old one.

**Rationale**:
- Reduces window of opportunity for token theft
- Invalidates stolen tokens after next legitimate refresh
- Detects token reuse (security incident)
- Best practice for refresh token security

**Alternative Considered**: Long-lived refresh tokens without rotation
**Rejected Because**: Higher security risk if token is compromised

## Performance Considerations

### Database Indexes
- Unique indexes on `User.email` and `User.employeeId`
- Index on `User.roleId` for join performance
- Index on `RefreshToken.token` for fast lookup
- Index on `RefreshToken.userId` for user token queries
- Index on `AuditLog.userId` and `AuditLog.action` for audit queries

### Query Optimization
- JWT strategy loads user with role and permissions in single query using Prisma includes
- Pagination on all list endpoints to prevent loading large datasets
- Conditional permission loading only when needed

### Caching Strategy (Future)
The system is designed to support caching:
- JWT payload contains minimal data to keep tokens small
- User permissions could be cached with TTL
- Role permissions could be cached globally
- Currently not implemented - add Redis when needed

## Security Architecture

### Defense in Depth
Multiple layers of security:
1. **Network Layer**: HTTPS in production (configured by infrastructure)
2. **Application Layer**: Rate limiting with `@nestjs/throttler`
3. **Authentication Layer**: JWT with short expiration
4. **Authorization Layer**: CASL permission checks
5. **Data Layer**: Parameterized queries via Prisma (SQL injection prevention)
6. **Audit Layer**: Comprehensive logging for forensics

### Password Security
- Bcrypt hashing with 12 salt rounds
- Password strength validation (8+ chars, uppercase, lowercase, number, special char)
- Passwords never logged or returned in responses
- Must change password flag for new users

### Token Security
- Short-lived access tokens (15 min)
- Refresh tokens stored in database (can be revoked)
- Token rotation on refresh
- Tokens never logged
- Bearer token scheme for API

### API Security
- Global JWT guard on all routes by default
- CORS configured for allowed origins
- Rate limiting to prevent brute force
- Input validation on all DTOs
- SQL injection prevention via Prisma parameterized queries
- XSS prevention via proper content-type headers

## Monitoring & Observability

### Audit Logging
All critical actions logged:
- User authentication (login, logout, token refresh)
- User management (create, update, delete, activate, reset password)
- Role management (create, update, delete, assign permissions)
- Failed login attempts
- Permission denials

### Session Tracking
Active sessions tracked with:
- Device information
- IP address
- User agent
- Start and end times
- Used for security monitoring and analytics

### Logging
Using Pino logger configured in application:
- Structured JSON logging
- Different log levels per environment
- Performance optimized
- Can be integrated with log aggregation services (e.g., ELK, CloudWatch)

## Future Enhancements

### Planned Features
1. **HRworks Integration**: Replace mock employees with real data from HRworks
2. **Two-Factor Authentication (2FA)**: Add TOTP or SMS-based 2FA
3. **OAuth2 Support**: Social login (Google, Microsoft)
4. **Password Reset via Email**: Self-service password reset
5. **Account Lockout**: Lock account after N failed login attempts
6. **Session Management UI**: Allow users to view and revoke active sessions
7. **Permission Templates**: Pre-defined permission sets for common roles
8. **Field-Level Permissions**: Using CASL's field-level authorization
9. **Conditional Permissions**: e.g., "can update own projects"
10. **API Key Authentication**: For service-to-service communication

### Scalability Considerations
- **Horizontal Scaling**: Stateless JWT allows multiple API instances
- **Database Scaling**: Read replicas for reporting queries
- **Caching Layer**: Redis for user permissions and sessions
- **CDN**: For static assets
- **Load Balancer**: For distributing traffic across instances

## Best Practices Followed

1. **DRY (Don't Repeat Yourself)**: Reusable decorators, guards, and services
2. **SOLID Principles**: Single responsibility for each module
3. **Type Safety**: Full TypeScript usage with strict mode
4. **Validation**: DTO validation on all inputs
5. **Error Handling**: Proper error messages and HTTP status codes
6. **Documentation**: Comprehensive Swagger/OpenAPI documentation
7. **Testing Ready**: Structure supports unit and integration tests
8. **Git Workflow**: Feature branches with descriptive commits
9. **Environment Configuration**: Separate configs for dev/staging/prod
10. **Database Migrations**: Version-controlled schema changes

## References

- [NestJS Documentation](https://docs.nestjs.com/)
- [Passport.js Documentation](http://www.passportjs.org/)
- [CASL Documentation](https://casl.js.org/)
- [Prisma Documentation](https://www.prisma.io/docs)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
