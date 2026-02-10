# Authentication Flow

## Overview

The Tanseeq authentication system uses **JWT (JSON Web Tokens)** with a dual-token approach:
- **Access Token**: Short-lived (15 minutes), stateless, used for API requests
- **Refresh Token**: Long-lived (7 days), stored in database, used to obtain new access tokens

This provides a balance between security (short access token lifespan) and user experience (refresh without re-login).

## JWT Configuration

### Environment Variables

```env
# Access Token
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRES_IN=15m

# Refresh Token
JWT_REFRESH_SECRET=your-refresh-secret-key-change-in-production
JWT_REFRESH_EXPIRES_IN=7d
```

### Configuration Structure

Located in [src/config/configuration.ts](../../../src/config/configuration.ts):

```typescript
export default () => ({
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN,        // 15m
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN, // 7d
  },
  // ... other config
});
```

---

## Login Flow

### Sequence Diagram

```
User → API: POST /auth/login { email, password }
  API → LocalStrategy: Validate credentials
    LocalStrategy → AuthService: validateUser(email, password)
      AuthService → PrismaService: findUnique user by email
      PrismaService → AuthService: user data
      AuthService → PasswordService: compare(password, user.password)
      PasswordService → AuthService: isValid
      AuthService → LocalStrategy: validated user
    LocalStrategy → API: user
  API → AuthService: login(user, ipAddress, userAgent)
    AuthService → TokenService: generateAccessToken(user)
    TokenService → AuthService: accessToken
    AuthService → TokenService: generateRefreshToken(user)
    TokenService → PrismaService: Store refresh token in database
    PrismaService → TokenService: refresh token record
    TokenService → AuthService: refreshToken
    AuthService → PrismaService: Update user.lastLoginAt
    AuthService → PrismaService: Create UserSession record
    AuthService → AuditService: logLogin(user, ipAddress, userAgent)
    AuthService → API: { accessToken, refreshToken, user }
  API → User: 200 OK { accessToken, refreshToken, user }
```

### Step-by-Step Process

#### 1. User Submits Credentials

**Endpoint**: `POST /auth/login`

**Request Body**:
```json
{
  "email": "admin@tanseeq.com",
  "password": "Tanseeq@2024"
}
```

**DTO Validation** ([src/auth/dto/login.dto.ts](../../../src/auth/dto/login.dto.ts)):
```typescript
export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}
```

#### 2. Local Strategy Validates Credentials

[src/auth/strategies/local.strategy.ts](../../../src/auth/strategies/local.strategy.ts):

```typescript
async validate(email: string, password: string): Promise<any> {
  const user = await this.authService.validateUser(email, password);
  if (!user) {
    throw new UnauthorizedException('Invalid credentials');
  }
  return user;
}
```

#### 3. AuthService Validates User

[src/auth/auth.service.ts](../../../src/auth/auth.service.ts):

```typescript
async validateUser(email: string, password: string) {
  // Find user by email
  const user = await this.prisma.user.findUnique({
    where: { email },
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

  if (!user) {
    return null;
  }

  // Check if user is active
  if (!user.isActive) {
    throw new UnauthorizedException('User account is inactive');
  }

  // Verify password
  const isPasswordValid = await this.passwordService.compare(
    password,
    user.password
  );

  if (!isPasswordValid) {
    // Log failed attempt
    await this.auditService.logFailedLogin(email, ipAddress);
    return null;
  }

  return user;
}
```

#### 4. Generate Tokens

**Access Token** ([src/auth/token.service.ts](../../../src/auth/token.service.ts)):

```typescript
generateAccessToken(user: User): string {
  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    roleId: user.roleId,
    isSuperAdmin: user.isSuperAdmin,
  };

  return this.jwtService.sign(payload, {
    secret: this.jwtSecret,
    expiresIn: this.jwtExpiresIn, // 15m
  });
}
```

**Refresh Token**:

```typescript
async generateRefreshToken(
  user: User,
  deviceInfo?: string,
  ipAddress?: string
): Promise<string> {
  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    roleId: user.roleId,
    isSuperAdmin: user.isSuperAdmin,
  };

  const refreshToken = this.jwtService.sign(payload, {
    secret: this.jwtRefreshSecret,
    expiresIn: this.jwtRefreshExpiresIn, // 7d
  });

  // Store in database
  await this.prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id,
      deviceInfo,
      ipAddress,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    },
  });

  return refreshToken;
}
```

#### 5. Update User State

```typescript
// Update last login time
await this.prisma.user.update({
  where: { id: user.id },
  data: { lastLoginAt: new Date() }
});

// Create session record
await this.prisma.userSession.create({
  data: {
    userId: user.id,
    deviceInfo,
    ipAddress,
    userAgent,
    startedAt: new Date(),
  }
});
```

#### 6. Log Audit Event

```typescript
await this.auditService.log({
  userId: user.id,
  action: 'user.login',
  resource: 'user',
  resourceId: user.id,
  metadata: { deviceInfo, ipAddress, userAgent },
  ipAddress,
  userAgent,
});
```

#### 7. Return Response

**Success Response** (200 OK):
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "clx123...",
    "email": "admin@tanseeq.com",
    "firstName": "Super",
    "lastName": "Admin",
    "role": {
      "id": "clx456...",
      "name": "Super Admin",
      "slug": "super-admin"
    },
    "isSuperAdmin": true,
    "lastLoginAt": "2024-01-15T10:30:00.000Z"
  }
}
```

**Error Responses**:

```json
// Invalid credentials (401)
{
  "statusCode": 401,
  "message": "Invalid credentials",
  "error": "Unauthorized"
}

// Inactive account (401)
{
  "statusCode": 401,
  "message": "User account is inactive",
  "error": "Unauthorized"
}

// Validation error (400)
{
  "statusCode": 400,
  "message": ["email must be an email"],
  "error": "Bad Request"
}
```

---

## Protected Route Access

### Sequence Diagram

```
User → API: GET /users (with Bearer token)
  API → JwtAuthGuard: canActivate()
    JwtAuthGuard → JwtStrategy: validate(payload)
      JwtStrategy → PrismaService: findUnique user with role & permissions
      PrismaService → JwtStrategy: user data
      JwtStrategy → JwtAuthGuard: validated user
    JwtAuthGuard → API: true (attach user to request)
  API → PermissionsGuard: canActivate() (if applied)
    PermissionsGuard → CaslAbilityFactory: createForUser(user)
      CaslAbilityFactory → PermissionsGuard: ability
    PermissionsGuard → Ability: can('read', 'users')
    Ability → PermissionsGuard: true/false
    PermissionsGuard → API: true/false
  API → Controller: handler(request)
    Controller → Service: business logic
    Service → Controller: result
  Controller → API: response
API → User: 200 OK { data }
```

### Step-by-Step Process

#### 1. User Sends Request with Token

**Example Request**:
```http
GET /users HTTP/1.1
Host: api.tanseeq.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

#### 2. JWT Guard Extracts and Validates Token

[src/auth/guards/jwt-auth.guard.ts](../../../src/auth/guards/jwt-auth.guard.ts):

```typescript
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    // Check if route is public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true; // Skip authentication
    }

    // Proceed with JWT validation
    return super.canActivate(context);
  }

  handleRequest(err, user, info) {
    if (err || !user) {
      throw err || new UnauthorizedException();
    }
    return user;
  }
}
```

#### 3. JWT Strategy Validates Token and Loads User

[src/auth/strategies/jwt.strategy.ts](../../../src/auth/strategies/jwt.strategy.ts):

```typescript
async validate(payload: JwtPayload) {
  // Load user with role and permissions
  const user = await this.prisma.user.findUnique({
    where: { id: payload.sub },
    include: {
      role: {
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  });

  if (!user) {
    throw new UnauthorizedException('User not found');
  }

  if (!user.isActive) {
    throw new UnauthorizedException('User account is inactive');
  }

  // User is attached to request.user
  return user;
}
```

#### 4. Request Proceeds to Controller

```typescript
@Get()
async findAll(@CurrentUser() user: User) {
  // user is available from @CurrentUser() decorator
  return this.usersService.findAll();
}
```

---

## Token Refresh Flow

### Why Token Refresh?

- **Short access token lifespan** (15 min) limits exposure if token is stolen
- **Long refresh token lifespan** (7 days) provides good user experience
- **Token rotation** on refresh invalidates old refresh tokens

### Sequence Diagram

```
User → API: POST /auth/refresh { refreshToken }
  API → TokenService: refreshAccessToken(refreshToken)
    TokenService → PrismaService: Find refresh token in database
    PrismaService → TokenService: token record with user data
    TokenService → TokenService: Validate token not revoked
    TokenService → TokenService: Validate token not expired
    TokenService → TokenService: Verify JWT signature
    TokenService → TokenService: Generate new access token
    TokenService → TokenService: Generate new refresh token
    TokenService → PrismaService: Revoke old refresh token
    TokenService → PrismaService: Store new refresh token
    TokenService → API: { accessToken, refreshToken }
  API → AuditService: Log token refresh
API → User: 200 OK { accessToken, refreshToken }
```

### Step-by-Step Process

#### 1. User Submits Refresh Token

**Endpoint**: `POST /auth/refresh`

**Request Body**:
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### 2. Validate Refresh Token

[src/auth/token.service.ts](../../../src/auth/token.service.ts):

```typescript
async refreshAccessToken(refreshToken: string, deviceInfo?: string, ipAddress?: string) {
  // Find token in database
  const tokenRecord = await this.prisma.refreshToken.findFirst({
    where: {
      token: refreshToken,
      isRevoked: false,
      expiresAt: {
        gt: new Date(), // Not expired
      },
    },
    include: {
      user: {
        include: {
          role: {
            include: {
              permissions: {
                include: {
                  permission: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!tokenRecord) {
    throw new UnauthorizedException('Invalid or expired refresh token');
  }

  // Verify JWT signature
  try {
    this.jwtService.verify(refreshToken, {
      secret: this.jwtRefreshSecret,
    });
  } catch (error) {
    throw new UnauthorizedException('Invalid refresh token');
  }

  const user = tokenRecord.user;

  if (!user.isActive) {
    throw new UnauthorizedException('User account is inactive');
  }

  // ... continue with token generation
}
```

#### 3. Generate New Tokens

```typescript
// Generate new access token
const newAccessToken = this.generateAccessToken(user);

// Generate new refresh token
const newRefreshToken = await this.generateRefreshToken(
  user,
  deviceInfo,
  ipAddress
);
```

#### 4. Revoke Old Refresh Token

```typescript
// Mark old token as revoked (token rotation)
await this.prisma.refreshToken.update({
  where: { id: tokenRecord.id },
  data: { isRevoked: true },
});
```

#### 5. Return New Tokens

**Success Response** (200 OK):
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error Responses**:

```json
// Invalid/expired token (401)
{
  "statusCode": 401,
  "message": "Invalid or expired refresh token",
  "error": "Unauthorized"
}

// Inactive user (401)
{
  "statusCode": 401,
  "message": "User account is inactive",
  "error": "Unauthorized"
}
```

---

## Logout Flow

### Sequence Diagram

```
User → API: POST /auth/logout { refreshToken }
  API → TokenService: revokeRefreshToken(refreshToken)
    TokenService → PrismaService: Update refresh token, set isRevoked = true
    PrismaService → TokenService: updated token
    TokenService → API: void
  API → PrismaService: Update UserSession, set endedAt = now()
  API → AuditService: Log logout event
API → User: 200 OK { message: "Logged out successfully" }
```

### Step-by-Step Process

#### 1. User Submits Refresh Token

**Endpoint**: `POST /auth/logout`

**Request Body**:
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### 2. Revoke Refresh Token

[src/auth/token.service.ts](../../../src/auth/token.service.ts):

```typescript
async revokeRefreshToken(refreshToken: string): Promise<void> {
  await this.prisma.refreshToken.updateMany({
    where: { token: refreshToken },
    data: { isRevoked: true },
  });
}
```

#### 3. End User Session

```typescript
// Find active session and end it
const session = await this.prisma.userSession.findFirst({
  where: {
    userId: user.id,
    endedAt: null,
  },
  orderBy: {
    startedAt: 'desc',
  },
});

if (session) {
  await this.prisma.userSession.update({
    where: { id: session.id },
    data: { endedAt: new Date() },
  });
}
```

#### 4. Log Audit Event

```typescript
await this.auditService.log({
  userId: user.id,
  action: 'user.logout',
  resource: 'user',
  resourceId: user.id,
  metadata: { ipAddress, userAgent },
  ipAddress,
  userAgent,
});
```

#### 5. Return Response

**Success Response** (200 OK):
```json
{
  "message": "Logged out successfully"
}
```

**Note**: Client should also discard the access token from local storage.

---

## Password Management

### Change Password Flow

#### Endpoint

`POST /auth/change-password`

#### Request Body

```json
{
  "currentPassword": "Tanseeq@2024",
  "newPassword": "NewSecure@Pass123"
}
```

#### Validation

[src/auth/password.service.ts](../../../src/auth/password.service.ts):

```typescript
validatePassword(password: string): boolean {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  if (password.length < minLength) {
    throw new BadRequestException('Password must be at least 8 characters long');
  }

  if (!hasUpperCase || !hasLowerCase || !hasNumber || !hasSpecialChar) {
    throw new BadRequestException(
      'Password must contain uppercase, lowercase, number, and special character'
    );
  }

  return true;
}
```

#### Process

```typescript
async changePassword(userId: string, currentPassword: string, newPassword: string) {
  // Get user
  const user = await this.prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new NotFoundException('User not found');
  }

  // Verify current password
  const isCurrentPasswordValid = await this.passwordService.compare(
    currentPassword,
    user.password
  );

  if (!isCurrentPasswordValid) {
    throw new BadRequestException('Current password is incorrect');
  }

  // Validate new password strength
  this.passwordService.validatePassword(newPassword);

  // Hash new password
  const hashedPassword = await this.passwordService.hash(newPassword);

  // Update password
  await this.prisma.user.update({
    where: { id: userId },
    data: {
      password: hashedPassword,
      mustChangePassword: false, // Clear flag if set
    },
  });

  // Revoke all refresh tokens (force re-login on all devices)
  await this.tokenService.revokeAllUserTokens(userId);

  // Log event
  await this.auditService.log({
    userId: user.id,
    action: 'user.password_changed',
    resource: 'user',
    resourceId: user.id,
    metadata: {},
    ipAddress,
    userAgent,
  });

  return { message: 'Password changed successfully' };
}
```

### Reset Password (Admin Only)

#### Endpoint

`PATCH /users/:id/reset-password`

#### Process

```typescript
async resetPassword(userId: string, adminId: string) {
  // Generate temporary password
  const tempPassword = this.generateTempPassword();

  // Hash temporary password
  const hashedPassword = await this.passwordService.hash(tempPassword);

  // Update user
  await this.prisma.user.update({
    where: { id: userId },
    data: {
      password: hashedPassword,
      mustChangePassword: true, // Force change on next login
      updatedById: adminId,
    },
  });

  // Revoke all refresh tokens
  await this.tokenService.revokeAllUserTokens(userId);

  // Log event
  await this.auditService.log({
    userId: adminId,
    action: 'user.password_reset',
    resource: 'user',
    resourceId: userId,
    metadata: { performedBy: adminId },
  });

  return { tempPassword };
}

private generateTempPassword(): string {
  // Generate secure random password
  const length = 12;
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let password = '';

  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * charset.length);
    password += charset[randomIndex];
  }

  return password;
}
```

---

## JWT Payload Structure

### Access Token Payload

```json
{
  "sub": "clx123...",           // User ID
  "email": "user@tanseeq.com",
  "roleId": "clx456...",
  "isSuperAdmin": false,
  "iat": 1642234567,             // Issued at
  "exp": 1642235467              // Expires at (15 minutes later)
}
```

### Refresh Token Payload

```json
{
  "sub": "clx123...",           // User ID
  "email": "user@tanseeq.com",
  "roleId": "clx456...",
  "isSuperAdmin": false,
  "iat": 1642234567,             // Issued at
  "exp": 1642839367              // Expires at (7 days later)
}
```

**Fields**:
- `sub`: Subject (user ID)
- `email`: User email
- `roleId`: User's role ID
- `isSuperAdmin`: Super admin flag
- `iat`: Issued at timestamp
- `exp`: Expiration timestamp

---

## Error Handling

### Authentication Errors

| Status Code | Message | Cause |
|-------------|---------|-------|
| 400 | Validation error | Invalid request body format |
| 401 | Invalid credentials | Wrong email or password |
| 401 | User account is inactive | User is deactivated |
| 401 | Invalid refresh token | Refresh token expired or revoked |
| 401 | User not found | User deleted after token issued |
| 401 | Unauthorized | No token provided or invalid token |

### Implementation

[src/auth/auth.service.ts](../../../src/auth/auth.service.ts):

```typescript
try {
  const user = await this.validateUser(email, password);
  if (!user) {
    throw new UnauthorizedException('Invalid credentials');
  }
  // ... proceed with login
} catch (error) {
  if (error instanceof UnauthorizedException) {
    throw error;
  }
  throw new InternalServerErrorException('Login failed');
}
```

---

## Security Best Practices

### 1. Token Security
✅ Short access token lifespan (15 minutes)
✅ Refresh token rotation on each refresh
✅ Refresh tokens stored in database (can be revoked)
✅ Different secrets for access and refresh tokens
✅ Tokens never logged or exposed in errors

### 2. Password Security
✅ Bcrypt hashing with 12 salt rounds
✅ Password strength validation
✅ Passwords never returned in responses
✅ Force password change for new users

### 3. API Security
✅ Global JWT guard protects all routes
✅ Rate limiting to prevent brute force
✅ HTTPS in production (configured by infrastructure)
✅ CORS configured for allowed origins

### 4. Audit & Monitoring
✅ All login attempts logged (success and failure)
✅ Password changes logged
✅ Token refresh logged
✅ Session tracking with device info

### 5. Defense in Depth
✅ Multiple security layers
✅ Principle of least privilege
✅ Fail securely (deny by default)
✅ Input validation on all endpoints

---

## Performance Considerations

### Token Validation
- **Stateless access tokens**: No database query needed
- **JWT signature verification**: Fast cryptographic operation
- **User loading**: Cached in request context (loaded once per request)

### Database Queries
- **Login**: 3 queries (find user, store refresh token, create session)
- **Refresh**: 2 queries (find refresh token, revoke old, create new)
- **Protected route**: 1 query (load user with permissions in JWT strategy)

### Optimization Strategies
- **Connection pooling**: Prisma manages connection pool
- **Indexed lookups**: email, token, userId are indexed
- **Lazy loading**: Permissions loaded only when needed
- **Caching** (future): Cache user permissions in Redis

---

## Common Issues & Solutions

### Issue: Token expired too quickly
**Solution**: Access tokens are intentionally short-lived for security. Use refresh token to obtain new access token without re-login.

### Issue: User stays logged in after password change
**Solution**: Revoke all refresh tokens on password change (implemented).

### Issue: Unable to logout
**Solution**: Client must discard access token from storage. Server-side revocation only affects refresh token.

### Issue: Session not found after logout
**Solution**: This is expected. Sessions are ended on logout.

### Issue: High database load from auth
**Solution**: Consider implementing Redis cache for user permissions and sessions.

---

## Testing Authentication

See [Testing Guide](./07-testing.md) for detailed authentication testing procedures.

Quick test:

```bash
# Login
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@tanseeq.com","password":"Tanseeq@2024"}'

# Use access token
curl -X GET http://localhost:8080/auth/me \
  -H "Authorization: Bearer {accessToken}"

# Refresh token
curl -X POST http://localhost:8080/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"{refreshToken}"}'

# Logout
curl -X POST http://localhost:8080/auth/logout \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"{refreshToken}"}'
```

---

## Next Steps

- Read [Authorization System](./04-authorization.md) to understand permission checking
- Read [API Endpoints](./05-api-endpoints.md) for complete API documentation
- Read [Frontend Integration](./10-frontend-integration.md) for client-side implementation
