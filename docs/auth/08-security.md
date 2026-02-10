# Security Considerations

## Overview

This document outlines security measures implemented in the Tanseeq authentication system and best practices for maintaining security in production environments.

## Security Layers

### 1. Authentication Security

#### JWT Token Security

**Access Tokens**:
- ✅ Short lifespan (15 minutes)
- ✅ Stateless (no database lookup required)
- ✅ Signed with strong secret (HMAC SHA-256)
- ✅ Contains minimal payload (user ID, email, role ID)
- ✅ Cannot be revoked before expiration (by design for performance)

**Refresh Tokens**:
- ✅ Long lifespan (7 days)
- ✅ Stored in database (can be revoked)
- ✅ Token rotation on each refresh
- ✅ Different secret from access tokens
- ✅ Tracked with device info and IP address
- ✅ Automatically revoked on password change

**Best Practices**:
```typescript
// ✅ DO: Use strong, random secrets
JWT_SECRET=64-character-random-string-from-secure-generator

// ❌ DON'T: Use weak or predictable secrets
JWT_SECRET=mysecret
JWT_SECRET=tanseeq123
```

**Secret Generation**:
```bash
# Generate strong JWT secrets
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Output example:
# a1b2c3d4e5f6...128 characters
```

**Token Storage**:
- ✅ Store secrets in environment variables
- ✅ Use secret management service in production (AWS Secrets Manager, Azure Key Vault)
- ❌ Never hardcode secrets in source code
- ❌ Never commit secrets to version control
- ❌ Never log tokens

---

#### Password Security

**Hashing**:
- ✅ Bcrypt with 12 salt rounds (adaptive hashing)
- ✅ Automatic salt generation per password
- ✅ Resistant to rainbow table attacks
- ✅ Computationally expensive (prevents brute force)

**Implementation**:
```typescript
// Password hashing
const hashedPassword = await bcrypt.hash(password, 12);

// Password comparison (constant-time)
const isValid = await bcrypt.compare(password, hashedPassword);
```

**Password Strength Requirements**:
- ✅ Minimum 8 characters
- ✅ At least one uppercase letter (A-Z)
- ✅ At least one lowercase letter (a-z)
- ✅ At least one number (0-9)
- ✅ At least one special character (!@#$%^&*...)

**Validation**:
```typescript
validatePassword(password: string): boolean {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  return (
    password.length >= minLength &&
    hasUpperCase &&
    hasLowerCase &&
    hasNumber &&
    hasSpecialChar
  );
}
```

**Best Practices**:
- ✅ Force password change for new users (`mustChangePassword` flag)
- ✅ Revoke all tokens on password change
- ✅ Never return passwords in API responses
- ✅ Never log passwords (even hashed)
- ❌ Don't email passwords (use password reset flow)
- ❌ Don't store passwords in plain text

---

### 2. Authorization Security

#### CASL Permission System

**Benefits**:
- ✅ Fine-grained access control
- ✅ Type-safe permissions
- ✅ Dynamic permission assignment
- ✅ Conditional permissions support (future)
- ✅ Centralized permission management

**Implementation**:
```typescript
// Check permissions before action
if (!ability.can('delete', 'users')) {
  throw new ForbiddenException('Insufficient permissions');
}

// Audit denied permissions
await this.auditService.logPermissionDenied(
  userId,
  'users',
  'delete',
  resourceId
);
```

**Best Practices**:
- ✅ Apply permission checks at controller level (guards)
- ✅ Add secondary checks in service layer for sensitive operations
- ✅ Log all permission denials for security monitoring
- ✅ Use principle of least privilege (minimum necessary permissions)
- ❌ Don't skip permission checks for "trusted" users
- ❌ Don't rely solely on frontend permission checks

---

#### Super Admin Protection

**Implementation**:
```typescript
// Super admin check
if (user.isSuperAdmin) {
  can('manage', 'all'); // Full access
}

// Prevent super admin deletion
if (targetUser.isSuperAdmin && !currentUser.isSuperAdmin) {
  throw new ForbiddenException('Cannot modify super admin');
}

// Prevent self-role-modification
if (targetUser.id === currentUser.id && dto.roleId) {
  throw new BadRequestException('Cannot update your own role');
}
```

**Best Practices**:
- ✅ Limit number of super admin accounts
- ✅ Use strong passwords for super admin accounts
- ✅ Enable 2FA for super admin (future enhancement)
- ✅ Monitor super admin actions closely
- ❌ Don't use super admin for regular operations
- ❌ Don't share super admin credentials

---

### 3. API Security

#### Rate Limiting

**Configuration**:
```typescript
// ThrottlerModule configuration
ThrottlerModule.forRoot({
  throttlers: [
    {
      ttl: 60, // Time window (seconds)
      limit: 100, // Max requests per window
    },
  ],
}),
```

**Protection Against**:
- ✅ Brute force attacks
- ✅ Denial of Service (DoS)
- ✅ Password guessing
- ✅ API abuse

**Rate Limit Response**:
```json
// 429 Too Many Requests
{
  "statusCode": 429,
  "message": "ThrottlerException: Too Many Requests"
}
```

**Headers**:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 47
X-RateLimit-Reset: 1642234567
```

**Best Practices**:
- ✅ Lower limits for auth endpoints (e.g., 10/minute for login)
- ✅ Higher limits for read operations
- ✅ Consider IP-based rate limiting
- ✅ Implement exponential backoff on client side
- ❌ Don't disable rate limiting in production

---

#### CORS (Cross-Origin Resource Sharing)

**Configuration**:
```typescript
// main.ts
app.enableCors({
  origin: [
    'https://admin.tanseeq.com',      // Admin panel
    'https://app.tanseeq.com',        // Mobile web app
    'http://localhost:3000',          // Development
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'PUT'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});
```

**Best Practices**:
- ✅ Whitelist specific origins (never use `*` in production)
- ✅ Enable credentials for cookie-based auth (if used)
- ✅ Restrict allowed methods to necessary ones
- ❌ Don't allow all origins in production
- ❌ Don't disable CORS

---

#### Input Validation

**Using class-validator**:
```typescript
export class CreateUserDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @MinLength(2)
  @MaxLength(50)
  firstName: string;

  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
  password: string;

  @IsUUID()
  roleId: string;
}
```

**Protection Against**:
- ✅ SQL injection (Prisma uses parameterized queries)
- ✅ XSS (Cross-Site Scripting)
- ✅ Command injection
- ✅ Path traversal
- ✅ Invalid data types

**Best Practices**:
- ✅ Validate all inputs at DTO level
- ✅ Sanitize user input before storage
- ✅ Use parameterized queries (Prisma does this automatically)
- ✅ Validate file uploads (if applicable)
- ❌ Don't trust client-side validation alone
- ❌ Don't execute user input as code

---

#### HTTP Security Headers

**Implementation** (using Helmet):
```typescript
// main.ts
import helmet from 'helmet';

app.use(helmet());
```

**Headers Set**:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- `Content-Security-Policy: default-src 'self'`

**Best Practices**:
- ✅ Use Helmet middleware
- ✅ Configure CSP (Content Security Policy)
- ✅ Enable HSTS in production
- ❌ Don't disable security headers

---

### 4. Database Security

#### Connection Security

**Production Connection String**:
```env
DATABASE_URL=postgresql://user:password@host:5432/db?sslmode=require&connection_limit=20
```

**Best Practices**:
- ✅ Use SSL/TLS for database connections (`sslmode=require`)
- ✅ Use strong database passwords
- ✅ Limit connection pool size
- ✅ Use read replicas for reporting queries
- ✅ Store connection strings in secret manager
- ❌ Don't expose database to internet
- ❌ Don't use default database credentials

---

#### SQL Injection Prevention

**Prisma Protection**:
```typescript
// ✅ SAFE: Prisma uses parameterized queries
await prisma.user.findUnique({
  where: { email: userInput },
});

// ✅ SAFE: Prisma raw query with parameters
await prisma.$queryRaw`
  SELECT * FROM users WHERE email = ${userInput}
`;

// ❌ UNSAFE: String concatenation (Prisma prevents this)
// await prisma.$queryRawUnsafe(
//   `SELECT * FROM users WHERE email = '${userInput}'`
// );
```

**Best Practices**:
- ✅ Always use Prisma's query builder
- ✅ Use `$queryRaw` with template literals (parameterized)
- ❌ Never use `$queryRawUnsafe` with user input
- ❌ Never concatenate user input into SQL queries

---

#### Data Encryption

**At Rest**:
- ✅ Database encryption (enable at database level)
- ✅ Backup encryption
- ✅ Password hashing (bcrypt)

**In Transit**:
- ✅ HTTPS for API communication
- ✅ SSL/TLS for database connections
- ✅ TLS for external API calls

**Sensitive Data**:
```typescript
// Exclude sensitive fields from responses
export class UserResponseDto {
  @Exclude()
  password: string; // Never returned

  @Exclude()
  refreshTokens: RefreshToken[]; // Never returned
}
```

---

### 5. Audit & Monitoring

#### Audit Logging

**Logged Events**:
- ✅ User authentication (login, logout, failed attempts)
- ✅ Password changes and resets
- ✅ User CRUD operations
- ✅ Role and permission changes
- ✅ Permission denials
- ✅ Token refresh

**Audit Log Structure**:
```typescript
{
  userId: string;
  action: string;       // e.g., "user.login"
  resource: string;     // e.g., "user"
  resourceId?: string;  // ID of affected resource
  metadata: object;     // Additional context
  ipAddress: string;    // Request origin
  userAgent: string;    // Client information
  createdAt: Date;      // Timestamp
}
```

**Best Practices**:
- ✅ Log all security-relevant events
- ✅ Include IP address and user agent
- ✅ Store detailed metadata for forensics
- ✅ Protect audit logs from tampering
- ✅ Archive old logs regularly
- ❌ Don't log sensitive data (passwords, tokens)
- ❌ Don't allow audit log deletion

---

#### Security Monitoring

**Metrics to Monitor**:
- Failed login attempts per user/IP
- Unusual access patterns (time, location)
- Permission denials
- Rate limit violations
- Token refresh frequency
- Account lockouts
- Super admin actions

**Alerting**:
- Multiple failed login attempts (potential brute force)
- Permission escalation attempts
- Unusual super admin activity
- Database connection failures
- High error rates

**Tools**:
- **Logging**: Pino (structured logging)
- **Monitoring**: Prometheus + Grafana
- **Alerting**: PagerDuty, Slack
- **Error Tracking**: Sentry
- **Log Aggregation**: ELK Stack, CloudWatch

---

### 6. Session Security

#### Session Management

**Implementation**:
```typescript
// Create session on login
await prisma.userSession.create({
  data: {
    userId: user.id,
    deviceInfo: request.headers['user-agent'],
    ipAddress: request.ip,
    userAgent: request.headers['user-agent'],
    startedAt: new Date(),
  },
});

// End session on logout
await prisma.userSession.update({
  where: { id: sessionId },
  data: { endedAt: new Date() },
});
```

**Session Tracking**:
- ✅ Track active sessions per user
- ✅ Store device information
- ✅ Store IP address
- ✅ Log session start and end times

**Best Practices**:
- ✅ Allow users to view active sessions
- ✅ Allow users to revoke sessions remotely
- ✅ Automatically end inactive sessions (future)
- ✅ Alert users of new login from unknown device (future)

---

#### Token Revocation

**Implementation**:
```typescript
// Revoke single token
await prisma.refreshToken.update({
  where: { token },
  data: { isRevoked: true },
});

// Revoke all user tokens (on password change)
await prisma.refreshToken.updateMany({
  where: { userId: user.id },
  data: { isRevoked: true },
});
```

**Automatic Revocation**:
- ✅ Password change
- ✅ Account deactivation
- ✅ Role change (optional)
- ✅ Logout
- ✅ Admin-initiated revocation

---

### 7. Production Security Checklist

#### Environment Variables

- [ ] Strong JWT secrets (64+ characters, randomly generated)
- [ ] Different secrets for access and refresh tokens
- [ ] Secrets stored in secret manager (not .env files)
- [ ] Database credentials in secret manager
- [ ] No secrets in version control
- [ ] Environment-specific configurations

#### Database

- [ ] SSL/TLS enabled for connections
- [ ] Strong database password
- [ ] Database not exposed to internet
- [ ] Regular backups configured
- [ ] Backup encryption enabled
- [ ] Connection pooling configured
- [ ] Read replicas for scaling (if needed)

#### API

- [ ] HTTPS enabled (SSL/TLS certificate)
- [ ] CORS configured with specific origins
- [ ] Rate limiting enabled
- [ ] Helmet middleware enabled
- [ ] Input validation on all endpoints
- [ ] Error messages don't leak sensitive info
- [ ] API versioning strategy in place

#### Authentication

- [ ] Password strength requirements enforced
- [ ] Bcrypt rounds set appropriately (12+)
- [ ] Token expiration times configured correctly
- [ ] Refresh token rotation enabled
- [ ] Account lockout after failed attempts (future)
- [ ] 2FA enabled for super admin (future)

#### Authorization

- [ ] Permission checks on all protected endpoints
- [ ] Principle of least privilege applied
- [ ] Super admin accounts limited
- [ ] Role-based access control tested
- [ ] Permission denials logged

#### Monitoring

- [ ] Logging enabled at appropriate level
- [ ] Audit logs capturing critical events
- [ ] Monitoring dashboard configured
- [ ] Alerts set up for security events
- [ ] Error tracking configured (Sentry, etc.)
- [ ] Log aggregation set up (ELK, CloudWatch)

#### Compliance

- [ ] GDPR compliance (if applicable)
- [ ] Data retention policy defined
- [ ] User data deletion process
- [ ] Privacy policy updated
- [ ] Terms of service updated
- [ ] Security incident response plan

---

### 8. Common Security Vulnerabilities & Mitigations

#### 1. SQL Injection

**Vulnerability**: Attacker injects SQL code through user input

**Mitigation**:
- ✅ Prisma uses parameterized queries
- ✅ Input validation with class-validator
- ❌ Never use `$queryRawUnsafe` with user input

---

#### 2. XSS (Cross-Site Scripting)

**Vulnerability**: Attacker injects malicious scripts

**Mitigation**:
- ✅ Input sanitization
- ✅ Output encoding
- ✅ Content Security Policy headers
- ✅ `X-XSS-Protection` header

---

#### 3. CSRF (Cross-Site Request Forgery)

**Vulnerability**: Attacker tricks user into making unwanted requests

**Mitigation**:
- ✅ Stateless JWT (no cookies)
- ✅ CORS configuration
- ✅ SameSite cookie attribute (if using cookies)
- ✅ CSRF tokens (if using cookies)

---

#### 4. Brute Force Attacks

**Vulnerability**: Attacker tries many password combinations

**Mitigation**:
- ✅ Rate limiting (10 login attempts per minute)
- ✅ Account lockout after N failed attempts (future)
- ✅ CAPTCHA after failed attempts (future)
- ✅ Strong password requirements
- ✅ Monitor failed login attempts

---

#### 5. Session Hijacking

**Vulnerability**: Attacker steals user's session token

**Mitigation**:
- ✅ HTTPS only (secure token transmission)
- ✅ Short access token lifespan (15 min)
- ✅ Token rotation on refresh
- ✅ IP address tracking
- ✅ Device fingerprinting
- ✅ Revoke tokens on suspicious activity

---

#### 6. Privilege Escalation

**Vulnerability**: User gains unauthorized elevated privileges

**Mitigation**:
- ✅ Cannot update own role
- ✅ Permission checks at multiple layers
- ✅ Audit logging of role changes
- ✅ Super admin protection
- ✅ Principle of least privilege

---

#### 7. Information Disclosure

**Vulnerability**: Sensitive information leaked in responses or logs

**Mitigation**:
- ✅ Never return passwords
- ✅ Generic error messages in production
- ✅ Exclude sensitive fields from DTOs
- ✅ Never log tokens or passwords
- ✅ Sanitize error responses

---

#### 8. Insecure Direct Object References (IDOR)

**Vulnerability**: User accesses resources by guessing IDs

**Mitigation**:
- ✅ Permission checks before resource access
- ✅ Validate user owns resource (if applicable)
- ✅ Use UUIDs instead of sequential IDs (CUID)
- ✅ Audit access attempts

---

### 9. Incident Response

#### Security Incident Types

1. **Unauthorized Access**
   - Failed login attempts
   - Compromised credentials
   - Privilege escalation

2. **Data Breach**
   - Database exposure
   - API vulnerability
   - Token theft

3. **Denial of Service**
   - DDoS attack
   - Resource exhaustion
   - Rate limit bypass

#### Response Steps

1. **Detect**
   - Monitor alerts
   - Review audit logs
   - Investigate anomalies

2. **Contain**
   - Revoke compromised tokens
   - Block suspicious IPs
   - Disable affected accounts
   - Take affected services offline if necessary

3. **Investigate**
   - Analyze audit logs
   - Identify affected users
   - Determine attack vector
   - Assess damage

4. **Remediate**
   - Patch vulnerabilities
   - Reset affected credentials
   - Restore from backups if needed
   - Update security measures

5. **Communicate**
   - Notify affected users
   - Report to authorities (if required)
   - Document incident
   - Update security policies

6. **Learn**
   - Post-mortem analysis
   - Update incident response plan
   - Improve monitoring
   - Security training

---

### 10. Security Best Practices Summary

#### Development

- ✅ Code review for security issues
- ✅ Use security linters (ESLint security plugin)
- ✅ Keep dependencies updated
- ✅ Follow OWASP guidelines
- ✅ Security testing before deployment

#### Deployment

- ✅ Use HTTPS everywhere
- ✅ Secrets in environment variables/secret manager
- ✅ Regular security audits
- ✅ Penetration testing
- ✅ Dependency vulnerability scanning

#### Operations

- ✅ Monitor security metrics
- ✅ Regular backup testing
- ✅ Incident response plan
- ✅ Security training for team
- ✅ Stay updated on security threats

---

## Security Resources

### Standards & Guidelines

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)

### Tools

- [Snyk](https://snyk.io/) - Dependency vulnerability scanning
- [npm audit](https://docs.npmjs.com/cli/v8/commands/npm-audit) - Built-in vulnerability checker
- [Helmet](https://helmetjs.github.io/) - HTTP security headers
- [OWASP ZAP](https://www.zaproxy.org/) - Security testing tool

### Learning

- [PortSwigger Web Security Academy](https://portswigger.net/web-security)
- [OWASP WebGoat](https://owasp.org/www-project-webgoat/)
- [Juice Shop](https://owasp.org/www-project-juice-shop/) - Intentionally insecure app for practice

---

## Next Steps

- Read [Seed Data](./09-seed-data.md) for information about default users and roles
- Read [Frontend Integration](./10-frontend-integration.md) for secure client-side implementation
- Set up security monitoring and alerting
- Schedule regular security audits
- Implement additional security features (2FA, account lockout, etc.)
