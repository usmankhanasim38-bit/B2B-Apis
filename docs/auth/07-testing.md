# Testing Guide

## Overview

This guide provides comprehensive testing procedures for the Tanseeq authentication and authorization system. It covers manual testing, automated testing, and testing with different user roles.

## Test Environment Setup

### Prerequisites

1. **Server running**: `npm run start:dev`
2. **Database seeded**: `npm run prisma:seed`
3. **API accessible**: http://localhost:8080

### Test Accounts

After seeding, these accounts are available:

| Email | Password | Role | Description |
|-------|----------|------|-------------|
| admin@tanseeq.com | Tanseeq@2024 | Super Admin | Full system access |
| ahmed.alfarsi@tanseeq.com | Tanseeq@2024 | Executive | Read-only projects and reports |
| fatima.alharthy@tanseeq.com | Tanseeq@2024 | Project Manager | Full project management |
| mohammed.albusaidi@tanseeq.com | Tanseeq@2024 | Quantity Surveyor | BOQ and cost reports |
| salim.albalushi@tanseeq.com | Tanseeq@2024 | Site Engineer | DSD management |
| khalid.almamari@tanseeq.com | Tanseeq@2024 | Foreman | DSD creation, labour assignment |
| rashid.alrawahi@tanseeq.com | Tanseeq@2024 | Timekeeper | Time tracking and reporting |

**Note**: All users have `mustChangePassword: true` by default. For testing, you may need to update this flag in the database.

---

## Testing Tools

### 1. Swagger UI (Recommended for Manual Testing)

**URL**: http://localhost:8080/api/docs

**Advantages**:
- Interactive interface
- Built-in authentication
- No additional setup required
- Automatically documents request/response formats

**Usage**:
1. Open Swagger UI
2. Click **Authorize** button
3. Enter: `Bearer {your-access-token}`
4. Test any endpoint

### 2. cURL (Command Line)

**Advantages**:
- Scriptable
- No GUI required
- Easy to share commands
- Available on all platforms

**Basic Usage**:
```bash
# Login
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@tanseeq.com","password":"Tanseeq@2024"}'
```

### 3. Postman

**Advantages**:
- User-friendly GUI
- Save requests and collections
- Environment variables
- Automated testing

**Setup**:
1. Import OpenAPI spec: http://localhost:8080/api/docs-json
2. Create environment with `baseUrl` and `accessToken` variables
3. Use variables in requests: `{{baseUrl}}/auth/login`

### 4. VS Code REST Client

**Advantages**:
- Test within VS Code
- Save requests as files
- Version control friendly

**Setup**:
1. Install "REST Client" extension
2. Create `.http` or `.rest` file
3. Write requests (see examples below)

---

## Authentication Flow Testing

### Test 1: Successful Login

**Endpoint**: `POST /auth/login`

**Request**:
```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@tanseeq.com",
    "password": "Tanseeq@2024"
  }'
```

**Expected Response** (200 OK):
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
    "isSuperAdmin": true
  }
}
```

**Verify**:
- ✅ Status code is 200
- ✅ Response contains `accessToken`
- ✅ Response contains `refreshToken`
- ✅ Response contains `user` object
- ✅ User has correct email and role

---

### Test 2: Failed Login - Invalid Credentials

**Request**:
```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@tanseeq.com",
    "password": "WrongPassword"
  }'
```

**Expected Response** (401 Unauthorized):
```json
{
  "statusCode": 401,
  "message": "Invalid credentials",
  "error": "Unauthorized"
}
```

**Verify**:
- ✅ Status code is 401
- ✅ Error message indicates invalid credentials
- ✅ No tokens returned

---

### Test 3: Failed Login - Inactive User

1. First, deactivate a user in Prisma Studio or via API
2. Attempt login:

**Request**:
```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "inactive@tanseeq.com",
    "password": "Tanseeq@2024"
  }'
```

**Expected Response** (401 Unauthorized):
```json
{
  "statusCode": 401,
  "message": "User account is inactive",
  "error": "Unauthorized"
}
```

---

### Test 4: Get Current User Profile

**Request**:
```bash
# Save accessToken from login
ACCESS_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

curl -X GET http://localhost:8080/auth/me \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response** (200 OK):
```json
{
  "id": "clx123...",
  "email": "admin@tanseeq.com",
  "firstName": "Super",
  "lastName": "Admin",
  "role": {
    "id": "clx456...",
    "name": "Super Admin",
    "permissions": [...]
  },
  "isSuperAdmin": true
}
```

**Verify**:
- ✅ Status code is 200
- ✅ User profile returned
- ✅ Role and permissions included

---

### Test 5: Access Protected Route Without Token

**Request**:
```bash
curl -X GET http://localhost:8080/auth/me
```

**Expected Response** (401 Unauthorized):
```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

**Verify**:
- ✅ Status code is 401
- ✅ Access denied without token

---

### Test 6: Token Refresh

**Request**:
```bash
# Save refreshToken from login
REFRESH_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

curl -X POST http://localhost:8080/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{\"refreshToken\": \"$REFRESH_TOKEN\"}"
```

**Expected Response** (200 OK):
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Verify**:
- ✅ Status code is 200
- ✅ New access token returned
- ✅ New refresh token returned (token rotation)
- ✅ Old refresh token no longer works

---

### Test 7: Token Refresh with Expired Token

1. Wait for refresh token to expire (7 days by default) or manually revoke
2. Attempt refresh:

**Expected Response** (401 Unauthorized):
```json
{
  "statusCode": 401,
  "message": "Invalid or expired refresh token",
  "error": "Unauthorized"
}
```

---

### Test 8: Logout

**Request**:
```bash
curl -X POST http://localhost:8080/auth/logout \
  -H "Content-Type: application/json" \
  -d "{\"refreshToken\": \"$REFRESH_TOKEN\"}"
```

**Expected Response** (200 OK):
```json
{
  "message": "Logged out successfully"
}
```

**Verify**:
- ✅ Status code is 200
- ✅ Refresh token is revoked (check in database)
- ✅ Cannot use refresh token again

---

### Test 9: Change Password

**Request**:
```bash
curl -X POST http://localhost:8080/auth/change-password \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "currentPassword": "Tanseeq@2024",
    "newPassword": "NewSecure@Pass123"
  }'
```

**Expected Response** (200 OK):
```json
{
  "message": "Password changed successfully"
}
```

**Verify**:
- ✅ Password changed in database
- ✅ All refresh tokens revoked (check database)
- ✅ Can login with new password
- ✅ Cannot login with old password

---

### Test 10: Change Password - Invalid Current Password

**Request**:
```bash
curl -X POST http://localhost:8080/auth/change-password \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "currentPassword": "WrongPassword",
    "newPassword": "NewSecure@Pass123"
  }'
```

**Expected Response** (400 Bad Request):
```json
{
  "statusCode": 400,
  "message": "Current password is incorrect",
  "error": "Bad Request"
}
```

---

### Test 11: Change Password - Weak New Password

**Request**:
```bash
curl -X POST http://localhost:8080/auth/change-password \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "currentPassword": "Tanseeq@2024",
    "newPassword": "weak"
  }'
```

**Expected Response** (400 Bad Request):
```json
{
  "statusCode": 400,
  "message": "Password must contain uppercase, lowercase, number, and special character",
  "error": "Bad Request"
}
```

---

## Authorization Testing

### Test 12: Super Admin - Full Access

**Login as Super Admin**:
```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@tanseeq.com","password":"Tanseeq@2024"}'
```

**Test Create User**:
```bash
curl -X POST http://localhost:8080/users \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newuser@tanseeq.com",
    "firstName": "New",
    "lastName": "User",
    "roleId": "{roleId}",
    "password": "TempPass@123"
  }'
```

**Expected**: ✅ Success (201 Created)

---

### Test 13: Foreman - Cannot Create Users

**Login as Foreman**:
```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"khalid.almamari@tanseeq.com","password":"Tanseeq@2024"}'
```

**Test Create User**:
```bash
curl -X POST http://localhost:8080/users \
  -H "Authorization: Bearer $FOREMAN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@tanseeq.com",
    "firstName": "Test",
    "lastName": "User",
    "roleId": "{roleId}",
    "password": "TempPass@123"
  }'
```

**Expected Response** (403 Forbidden):
```json
{
  "statusCode": 403,
  "message": "Insufficient permissions: create on users",
  "error": "Forbidden"
}
```

---

### Test 14: Executive - View Projects (Read Only)

**Login as Executive**:
```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ahmed.alfarsi@tanseeq.com","password":"Tanseeq@2024"}'
```

**Test View Users** (should succeed):
```bash
curl -X GET http://localhost:8080/users \
  -H "Authorization: Bearer $EXECUTIVE_TOKEN"
```

**Expected**: ❌ Forbidden (Executives don't have users.read permission)

**Test View Reports** (should succeed if reports module exists):
```bash
curl -X GET http://localhost:8080/reports \
  -H "Authorization: Bearer $EXECUTIVE_TOKEN"
```

**Expected**: ✅ Success (Executives have reports.view_all permission)

---

### Test 15: Project Manager - Full Project Management

**Login as Project Manager**:
```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"fatima.alharthy@tanseeq.com","password":"Tanseeq@2024"}'
```

**Test Create Project**:
```bash
curl -X POST http://localhost:8080/projects \
  -H "Authorization: Bearer $PM_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Project",
    "description": "Test"
  }'
```

**Expected**: ✅ Success (PMs have projects.create permission)

**Test Assign Resources**:
```bash
curl -X POST http://localhost:8080/projects/{id}/assign-resources \
  -H "Authorization: Bearer $PM_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "labourIds": ["labour1"],
    "plantIds": ["plant1"]
  }'
```

**Expected**: ✅ Success (PMs have projects.assign_resources permission)

---

## User Management Testing

### Test 16: Create User

**Request** (as Super Admin):
```bash
curl -X POST http://localhost:8080/users \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test.user@tanseeq.com",
    "firstName": "Test",
    "lastName": "User",
    "phone": "+96812345678",
    "employeeId": "EMP999",
    "roleId": "{roleId}",
    "password": "TempPass@123"
  }'
```

**Expected Response** (201 Created):
```json
{
  "id": "clx123...",
  "email": "test.user@tanseeq.com",
  "firstName": "Test",
  "lastName": "User",
  "phone": "+96812345678",
  "employeeId": "EMP999",
  "role": {...},
  "mustChangePassword": true,
  "isActive": true
}
```

**Verify**:
- ✅ User created in database
- ✅ Password is hashed (check in Prisma Studio)
- ✅ `mustChangePassword` is true
- ✅ Audit log created

---

### Test 17: Create User - Duplicate Email

**Request**:
```bash
curl -X POST http://localhost:8080/users \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@tanseeq.com",
    "firstName": "Duplicate",
    "lastName": "User",
    "roleId": "{roleId}",
    "password": "TempPass@123"
  }'
```

**Expected Response** (400 Bad Request):
```json
{
  "statusCode": 400,
  "message": "User with email admin@tanseeq.com already exists",
  "error": "Bad Request"
}
```

---

### Test 18: List Users with Pagination

**Request**:
```bash
curl -X GET "http://localhost:8080/users?page=1&limit=10" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response** (200 OK):
```json
{
  "data": [...],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 21,
    "totalPages": 3
  }
}
```

**Verify**:
- ✅ Returns correct number of users per page
- ✅ Meta contains pagination info
- ✅ Can navigate to next page

---

### Test 19: Search Users

**Request**:
```bash
curl -X GET "http://localhost:8080/users?search=ahmed" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected**: Returns users with "ahmed" in name or email

---

### Test 20: Filter Users by Role

**Request**:
```bash
curl -X GET "http://localhost:8080/users?roleId={roleId}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected**: Returns only users with specified role

---

### Test 21: Update User

**Request**:
```bash
curl -X PATCH http://localhost:8080/users/{userId} \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Updated",
    "phone": "+96899999999"
  }'
```

**Expected Response** (200 OK):
```json
{
  "id": "{userId}",
  "firstName": "Updated",
  "phone": "+96899999999",
  ...
}
```

**Verify**:
- ✅ User updated in database
- ✅ `updatedAt` timestamp changed
- ✅ Audit log created

---

### Test 22: Update User - Cannot Update Own Role

**Request** (as logged-in user):
```bash
curl -X PATCH http://localhost:8080/users/{currentUserId} \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "roleId": "{differentRoleId}"
  }'
```

**Expected Response** (400 Bad Request):
```json
{
  "statusCode": 400,
  "message": "Cannot update your own role",
  "error": "Bad Request"
}
```

---

### Test 23: Deactivate User

**Request**:
```bash
curl -X DELETE http://localhost:8080/users/{userId} \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response** (200 OK):
```json
{
  "message": "User deactivated successfully"
}
```

**Verify**:
- ✅ User's `isActive` set to false in database
- ✅ User cannot login
- ✅ Audit log created

---

### Test 24: Activate User

**Request**:
```bash
curl -X PATCH http://localhost:8080/users/{userId}/activate \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response** (200 OK):
```json
{
  "message": "User activated successfully"
}
```

**Verify**:
- ✅ User's `isActive` set to true
- ✅ User can login again

---

### Test 25: Reset Password

**Request** (as Super Admin):
```bash
curl -X PATCH http://localhost:8080/users/{userId}/reset-password \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response** (200 OK):
```json
{
  "tempPassword": "RandomPass@987"
}
```

**Verify**:
- ✅ Temporary password returned
- ✅ User's `mustChangePassword` set to true
- ✅ User can login with temp password
- ✅ User is forced to change password on next login
- ✅ All user's refresh tokens revoked

---

## Role Management Testing

### Test 26: List All Roles

**Request**:
```bash
curl -X GET http://localhost:8080/roles \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response** (200 OK):
```json
[
  {
    "id": "clx123...",
    "name": "Super Admin",
    "slug": "super-admin",
    "isSystem": true,
    "isActive": true
  },
  ...
]
```

**Verify**:
- ✅ Returns all 7 system roles
- ✅ System roles have `isSystem: true`

---

### Test 27: Get Role with Permissions

**Request**:
```bash
curl -X GET http://localhost:8080/roles/{roleId} \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response** (200 OK):
```json
{
  "id": "clx123...",
  "name": "Project Manager",
  "permissions": [
    {
      "permission": {
        "resource": "projects",
        "action": "create",
        "category": "project_management"
      }
    },
    ...
  ],
  "userCount": 3
}
```

**Verify**:
- ✅ Returns role details
- ✅ Includes assigned permissions
- ✅ Includes user count

---

### Test 28: Create Custom Role

**Request** (as Super Admin):
```bash
curl -X POST http://localhost:8080/roles \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Site Supervisor",
    "slug": "site-supervisor",
    "description": "Supervises site operations"
  }'
```

**Expected Response** (201 Created):
```json
{
  "id": "clx123...",
  "name": "Site Supervisor",
  "slug": "site-supervisor",
  "isSystem": false,
  "isActive": true
}
```

**Verify**:
- ✅ Role created with `isSystem: false`
- ✅ Can be modified and deleted

---

### Test 29: Assign Permissions to Role

**Request**:
```bash
curl -X POST http://localhost:8080/roles/{roleId}/permissions \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "permissionIds": ["{permId1}", "{permId2}", "{permId3}"]
  }'
```

**Expected Response** (200 OK):
```json
{
  "message": "Permissions assigned successfully",
  "assignedCount": 3
}
```

**Verify**:
- ✅ Permissions assigned in database
- ✅ Users with this role now have these permissions
- ✅ Audit log created

---

### Test 30: Remove Permission from Role

**Request**:
```bash
curl -X DELETE http://localhost:8080/roles/{roleId}/permissions/{permissionId} \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response** (200 OK):
```json
{
  "message": "Permission removed successfully"
}
```

**Verify**:
- ✅ Permission removed from role
- ✅ Users with this role lose this permission

---

### Test 31: Delete System Role (Should Fail)

**Request**:
```bash
curl -X DELETE http://localhost:8080/roles/{systemRoleId} \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response** (400 Bad Request):
```json
{
  "statusCode": 400,
  "message": "Cannot delete system role",
  "error": "Bad Request"
}
```

---

### Test 32: Delete Role with Assigned Users (Should Fail)

**Request**:
```bash
curl -X DELETE http://localhost:8080/roles/{roleIdWithUsers} \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response** (400 Bad Request):
```json
{
  "statusCode": 400,
  "message": "Cannot delete role with assigned users",
  "error": "Bad Request"
}
```

---

## Audit Log Testing

### Test 33: View Audit Logs

**Request** (as Super Admin):
```bash
curl -X GET "http://localhost:8080/audit?page=1&limit=50" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected Response** (200 OK):
```json
{
  "data": [
    {
      "id": "clx123...",
      "userId": "clx456...",
      "action": "user.login",
      "resource": "user",
      "metadata": {...},
      "ipAddress": "192.168.1.100",
      "createdAt": "2024-01-15T10:30:00.000Z"
    },
    ...
  ],
  "meta": {...}
}
```

**Verify**:
- ✅ Returns audit logs
- ✅ Includes user information
- ✅ Includes metadata

---

### Test 34: Filter Audit Logs

**Request**:
```bash
curl -X GET "http://localhost:8080/audit?userId={userId}&action=user.login" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

**Expected**: Returns only login actions for specific user

---

## Integration Testing Scenarios

### Scenario 1: Complete User Lifecycle

1. **Create user** (Super Admin)
2. **Login with temp password** (New user)
3. **Change password** (New user forced to)
4. **Logout**
5. **Login with new password**
6. **Access allowed endpoints** (based on role)
7. **Attempt unauthorized action** (should fail)
8. **Deactivate user** (Super Admin)
9. **Attempt login** (should fail)
10. **Activate user** (Super Admin)
11. **Login again** (should succeed)

---

### Scenario 2: Token Lifecycle

1. **Login** (get access and refresh tokens)
2. **Access protected endpoint** (with access token)
3. **Wait 15 minutes** (access token expires)
4. **Access protected endpoint** (should fail with 401)
5. **Refresh tokens** (with refresh token)
6. **Access protected endpoint** (with new access token)
7. **Logout** (revoke refresh token)
8. **Attempt refresh** (should fail with 401)

---

### Scenario 3: Role-Based Access

1. **Login as Foreman**
2. **Create DSD** (should succeed)
3. **Assign labour** (should succeed)
4. **Try to approve DSD** (should fail - requires PM role)
5. **Try to create user** (should fail - requires Super Admin)
6. **Login as Project Manager**
7. **Approve DSD** (should succeed)
8. **Try to create user** (should fail - requires Super Admin)

---

## Performance Testing

### Test Response Times

```bash
# Test login performance
time curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@tanseeq.com","password":"Tanseeq@2024"}'

# Expected: < 500ms

# Test protected endpoint
time curl -X GET http://localhost:8080/users \
  -H "Authorization: Bearer $ACCESS_TOKEN"

# Expected: < 200ms
```

---

## Security Testing

### Test 35: SQL Injection Attempt

**Request**:
```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@tanseeq.com\" OR \"1\"=\"1",
    "password": "anything"
  }'
```

**Expected**: ✅ Fails gracefully (Prisma prevents SQL injection)

---

### Test 36: XSS Attempt

**Request**:
```bash
curl -X POST http://localhost:8080/users \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "firstName": "<script>alert(\"XSS\")</script>",
    "lastName": "User",
    "roleId": "{roleId}",
    "password": "Pass@123"
  }'
```

**Expected**: ✅ Script tags stored as plain text, not executed

---

### Test 37: Rate Limiting

**Request** (repeat 100+ times rapidly):
```bash
for i in {1..100}; do
  curl -X POST http://localhost:8080/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@example.com","password":"wrong"}'
done
```

**Expected**: ✅ Returns 429 after rate limit exceeded

---

## Troubleshooting Failed Tests

### Issue: All tests return 401

**Cause**: Token expired or invalid

**Solution**:
1. Login again to get fresh token
2. Check token format: `Bearer {token}` (note the space)
3. Verify JWT_SECRET is same in .env

---

### Issue: Permission tests fail unexpectedly

**Cause**: Database not seeded or permissions not assigned

**Solution**:
```bash
# Re-seed database
npm run prisma:seed

# Verify permissions in Prisma Studio
npm run prisma:studio
```

---

### Issue: Cannot create users

**Cause**: Role ID invalid or user not Super Admin

**Solution**:
1. Get valid role ID from GET /roles
2. Verify you're logged in as Super Admin
3. Check audit logs for details

---

## Automated Testing (Future)

### Jest Unit Tests

```typescript
// Example: auth.service.spec.ts
describe('AuthService', () => {
  it('should validate user with correct credentials', async () => {
    const result = await authService.validateUser(
      'admin@tanseeq.com',
      'Tanseeq@2024'
    );
    expect(result).toBeDefined();
    expect(result.email).toBe('admin@tanseeq.com');
  });

  it('should return null for invalid credentials', async () => {
    const result = await authService.validateUser(
      'admin@tanseeq.com',
      'wrong'
    );
    expect(result).toBeNull();
  });
});
```

### E2E Tests

```typescript
// Example: auth.e2e-spec.ts
describe('Auth (e2e)', () => {
  it('/auth/login (POST)', () => {
    return request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@tanseeq.com', password: 'Tanseeq@2024' })
      .expect(200)
      .expect((res) => {
        expect(res.body).toHaveProperty('accessToken');
        expect(res.body).toHaveProperty('refreshToken');
      });
  });
});
```

---

## Testing Checklist

Before deploying to production, verify:

- [ ] All authentication endpoints work
- [ ] Token refresh works correctly
- [ ] Logout revokes refresh tokens
- [ ] Password change works and revokes tokens
- [ ] Super Admin has full access
- [ ] Non-admin users cannot access admin endpoints
- [ ] Permission checks work for all roles
- [ ] Audit logs are created for critical actions
- [ ] Rate limiting is enabled
- [ ] Invalid credentials return 401
- [ ] Inactive users cannot login
- [ ] Password strength validation works
- [ ] Cannot update own role
- [ ] Cannot delete self
- [ ] System roles cannot be deleted
- [ ] Pagination works correctly
- [ ] Search and filtering work
- [ ] Swagger documentation is accurate

---

## Next Steps

- Read [Security Considerations](./08-security.md) for production security guidelines
- Read [Frontend Integration](./10-frontend-integration.md) for client-side implementation
- Set up automated testing with Jest
- Configure CI/CD pipeline with automated tests
