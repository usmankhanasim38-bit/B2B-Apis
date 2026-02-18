# API Endpoints

## Base URL

- **Development**: `http://localhost:8080`
- **Staging**: `https://staging-api.tanseeq.com` (to be configured)
- **Production**: `https://api.tanseeq.com` (to be configured)

## API Documentation

Interactive API documentation is available via Swagger/OpenAPI:

- **Local**: http://localhost:8080/api/docs
- **Staging**: https://staging-api.tanseeq.com/api/docs
- **Production**: https://api.tanseeq.com/api/docs

---

## Authentication Endpoints

### POST /auth/login

Login with email and password.

**Access**: Public (no authentication required)

**Request Body**:
```json
{
  "email": "admin@tanseeq.com",
  "password": "Tanseeq@2024"
}
```

**Success Response** (200 OK):
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "clx123abc...",
    "email": "admin@tanseeq.com",
    "firstName": "Super",
    "lastName": "Admin",
    "phone": null,
    "employeeId": null,
    "roleId": "clx456def...",
    "role": {
      "id": "clx456def...",
      "name": "Super Admin",
      "slug": "super-admin",
      "description": "System administrator with full access"
    },
    "isSuperAdmin": true,
    "isActive": true,
    "lastLoginAt": "2024-01-15T10:30:45.123Z",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-15T10:30:45.123Z"
  }
}
```

**Error Responses**:
```json
// 401 - Invalid credentials
{
  "statusCode": 401,
  "message": "Invalid credentials",
  "error": "Unauthorized"
}

// 401 - Inactive account
{
  "statusCode": 401,
  "message": "User account is inactive",
  "error": "Unauthorized"
}

// 400 - Validation error
{
  "statusCode": 400,
  "message": ["email must be an email"],
  "error": "Bad Request"
}
```

---

### POST /auth/refresh

Refresh access token using refresh token.

**Access**: Public (no authentication required)

**Request Body**:
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Success Response** (200 OK):
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error Responses**:
```json
// 401 - Invalid/expired refresh token
{
  "statusCode": 401,
  "message": "Invalid or expired refresh token",
  "error": "Unauthorized"
}

// 401 - User account inactive
{
  "statusCode": 401,
  "message": "User account is inactive",
  "error": "Unauthorized"
}
```

---

### POST /auth/logout

Logout and revoke refresh token.

**Access**: Public (no authentication required, but requires refresh token)

**Request Body**:
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Success Response** (200 OK):
```json
{
  "message": "Logged out successfully"
}
```

**Note**: Client should also discard the access token from local storage.

---

### POST /auth/change-password

Change current user's password.

**Access**: Authenticated (requires valid access token)

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Request Body**:
```json
{
  "currentPassword": "Tanseeq@2024",
  "newPassword": "NewSecure@Pass123"
}
```

**Success Response** (200 OK):
```json
{
  "message": "Password changed successfully"
}
```

**Error Responses**:
```json
// 400 - Incorrect current password
{
  "statusCode": 400,
  "message": "Current password is incorrect",
  "error": "Bad Request"
}

// 400 - Weak new password
{
  "statusCode": 400,
  "message": "Password must contain uppercase, lowercase, number, and special character",
  "error": "Bad Request"
}

// 401 - Not authenticated
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

**Note**: All refresh tokens are revoked after password change. User must login again on all devices.

---

### GET /auth/me

Get current user profile.

**Access**: Authenticated (requires valid access token)

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Success Response** (200 OK):
```json
{
  "id": "clx123abc...",
  "email": "admin@tanseeq.com",
  "firstName": "Super",
  "lastName": "Admin",
  "phone": null,
  "employeeId": null,
  "roleId": "clx456def...",
  "role": {
    "id": "clx456def...",
    "name": "Super Admin",
    "slug": "super-admin",
    "description": "System administrator with full access",
    "permissions": [
      {
        "id": "clx789ghi...",
        "permissionId": "clx101jkl...",
        "permission": {
          "id": "clx101jkl...",
          "resource": "users",
          "action": "create",
          "category": "user_management",
          "description": "Create new users"
        }
      }
      // ... more permissions
    ]
  },
  "isSuperAdmin": true,
  "isActive": true,
  "lastLoginAt": "2024-01-15T10:30:45.123Z",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-15T10:30:45.123Z"
}
```

---

## User Management Endpoints

### POST /users

Create a new user.

**Access**: Authenticated + `users.create` permission

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Request Body**:
```json
{
  "email": "ahmed.alfarsi@tanseeq.com",
  "firstName": "Ahmed",
  "lastName": "Al-Farsi",
  "phone": "+96812345678",
  "employeeId": "EMP021",
  "roleId": "clx789role...",
  "password": "TempPass@123"
}
```

**Success Response** (201 Created):
```json
{
  "id": "clx123new...",
  "email": "ahmed.alfarsi@tanseeq.com",
  "firstName": "Ahmed",
  "lastName": "Al-Farsi",
  "phone": "+96812345678",
  "employeeId": "EMP021",
  "roleId": "clx789role...",
  "role": {
    "id": "clx789role...",
    "name": "Project Manager",
    "slug": "project-manager"
  },
  "isSuperAdmin": false,
  "isActive": true,
  "mustChangePassword": true,
  "lastLoginAt": null,
  "createdAt": "2024-01-15T11:00:00.000Z",
  "updatedAt": "2024-01-15T11:00:00.000Z",
  "createdById": "clx123admin..."
}
```

**Error Responses**:
```json
// 400 - Duplicate email
{
  "statusCode": 400,
  "message": "User with email ahmed.alfarsi@tanseeq.com already exists",
  "error": "Bad Request"
}

// 403 - Insufficient permissions
{
  "statusCode": 403,
  "message": "Insufficient permissions: create on users",
  "error": "Forbidden"
}

// 404 - Role not found
{
  "statusCode": 404,
  "message": "Role not found",
  "error": "Not Found"
}
```

---

### GET /users

List users with pagination, search, and filtering.

**Access**: Authenticated + `users.read` permission

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Query Parameters**:
- `page` (number, default: 1) - Page number
- `limit` (number, default: 10, max: 100) - Items per page
- `search` (string, optional) - Search by name or email
- `roleId` (string, optional) - Filter by role ID
- `isActive` (boolean, optional) - Filter by active status
- `sortBy` (string, default: 'createdAt') - Sort field
- `sortOrder` ('asc' | 'desc', default: 'desc') - Sort order

**Example Request**:
```
GET /users?page=1&limit=10&search=ahmed&roleId=clx789role&isActive=true&sortBy=firstName&sortOrder=asc
```

**Success Response** (200 OK):
```json
{
  "data": [
    {
      "id": "clx123...",
      "email": "ahmed.alfarsi@tanseeq.com",
      "firstName": "Ahmed",
      "lastName": "Al-Farsi",
      "phone": "+96812345678",
      "employeeId": "EMP001",
      "role": {
        "id": "clx789...",
        "name": "Project Manager",
        "slug": "project-manager"
      },
      "isSuperAdmin": false,
      "isActive": true,
      "lastLoginAt": "2024-01-15T10:00:00.000Z",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-15T10:00:00.000Z"
    }
    // ... more users
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 21,
    "totalPages": 3
  }
}
```

---

### GET /users/:id

Get user details by ID.

**Access**: Authenticated + `users.read` permission

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Success Response** (200 OK):
```json
{
  "id": "clx123...",
  "email": "ahmed.alfarsi@tanseeq.com",
  "firstName": "Ahmed",
  "lastName": "Al-Farsi",
  "phone": "+96812345678",
  "employeeId": "EMP001",
  "roleId": "clx789...",
  "role": {
    "id": "clx789...",
    "name": "Project Manager",
    "slug": "project-manager",
    "description": "Manages projects and resources"
  },
  "isSuperAdmin": false,
  "isActive": true,
  "mustChangePassword": false,
  "lastLoginAt": "2024-01-15T10:00:00.000Z",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-15T10:00:00.000Z",
  "createdById": "clx456...",
  "updatedById": "clx456..."
}
```

**Error Responses**:
```json
// 404 - User not found
{
  "statusCode": 404,
  "message": "User not found",
  "error": "Not Found"
}

// 403 - Insufficient permissions
{
  "statusCode": 403,
  "message": "Insufficient permissions: read on users",
  "error": "Forbidden"
}
```

---

### PATCH /users/:id

Update user information.

**Access**: Authenticated + `users.update` permission

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Request Body** (all fields optional):
```json
{
  "firstName": "Ahmad",
  "lastName": "Al-Farsi",
  "phone": "+96812345679",
  "employeeId": "EMP001A",
  "roleId": "clx789newrole..."
}
```

**Success Response** (200 OK):
```json
{
  "id": "clx123...",
  "email": "ahmed.alfarsi@tanseeq.com",
  "firstName": "Ahmad",
  "lastName": "Al-Farsi",
  "phone": "+96812345679",
  "employeeId": "EMP001A",
  "roleId": "clx789newrole...",
  "role": {
    "id": "clx789newrole...",
    "name": "Site Engineer",
    "slug": "site-engineer"
  },
  "isSuperAdmin": false,
  "isActive": true,
  "updatedAt": "2024-01-15T11:30:00.000Z",
  "updatedById": "clx456admin..."
}
```

**Error Responses**:
```json
// 400 - Duplicate email/employeeId
{
  "statusCode": 400,
  "message": "Email already in use",
  "error": "Bad Request"
}

// 400 - Cannot update own role
{
  "statusCode": 400,
  "message": "Cannot update your own role",
  "error": "Bad Request"
}

// 404 - User/Role not found
{
  "statusCode": 404,
  "message": "User not found",
  "error": "Not Found"
}
```

---

### DELETE /users/:id

Deactivate user (soft delete).

**Access**: Authenticated + `users.delete` permission

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Success Response** (200 OK):
```json
{
  "message": "User deactivated successfully"
}
```

**Error Responses**:
```json
// 400 - Cannot delete self
{
  "statusCode": 400,
  "message": "Cannot deactivate your own account",
  "error": "Bad Request"
}

// 404 - User not found
{
  "statusCode": 404,
  "message": "User not found",
  "error": "Not Found"
}
```

---

### PATCH /users/:id/activate

Reactivate a deactivated user.

**Access**: Authenticated + `users.activate` permission

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Success Response** (200 OK):
```json
{
  "message": "User activated successfully"
}
```

---

### PATCH /users/:id/reset-password

Reset user password (admin only).

**Access**: Authenticated + `users.update` permission

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Success Response** (200 OK):
```json
{
  "tempPassword": "RandomPass@987"
}
```

**Note**:
- Temporary password is returned once
- User's `mustChangePassword` flag is set to true
- All user's refresh tokens are revoked
- User must login with temp password and change it immediately

---

## Role Management Endpoints

### POST /roles

Create a new role.

**Access**: Authenticated + `roles.create` permission (Super Admin only)

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Request Body**:
```json
{
  "name": "Site Supervisor",
  "slug": "site-supervisor",
  "description": "Supervises site operations and manages foremen"
}
```

**Success Response** (201 Created):
```json
{
  "id": "clx123newrole...",
  "name": "Site Supervisor",
  "slug": "site-supervisor",
  "description": "Supervises site operations and manages foremen",
  "isSystem": false,
  "isActive": true,
  "createdAt": "2024-01-15T12:00:00.000Z",
  "updatedAt": "2024-01-15T12:00:00.000Z"
}
```

**Error Responses**:
```json
// 400 - Duplicate name/slug
{
  "statusCode": 400,
  "message": "Role with name Site Supervisor already exists",
  "error": "Bad Request"
}
```

---

### GET /roles

List all roles.

**Access**: Authenticated (all users can view roles)

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Query Parameters**:
- `includeInactive` (boolean, default: false) - Include inactive roles

**Success Response** (200 OK):
```json
[
  {
    "id": "clx123...",
    "name": "Super Admin",
    "slug": "super-admin",
    "description": "System administrator with full access",
    "isSystem": true,
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  {
    "id": "clx456...",
    "name": "Project Manager",
    "slug": "project-manager",
    "description": "Manages projects and resources",
    "isSystem": true,
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
  // ... more roles
]
```

---

### GET /roles/:id

Get role details with assigned permissions.

**Access**: Authenticated + `roles.read` permission

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Success Response** (200 OK):
```json
{
  "id": "clx123...",
  "name": "Project Manager",
  "slug": "project-manager",
  "description": "Manages projects and resources",
  "isSystem": true,
  "isActive": true,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z",
  "permissions": [
    {
      "id": "clx789...",
      "permissionId": "clx101...",
      "permission": {
        "id": "clx101...",
        "resource": "projects",
        "action": "create",
        "category": "project_management",
        "description": "Create new projects",
        "isActive": true
      },
      "conditions": null,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
    // ... more permissions
  ],
  "userCount": 5
}
```

---

### PATCH /roles/:id

Update role information.

**Access**: Authenticated + `roles.update` permission (Super Admin only)

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Request Body** (all fields optional):
```json
{
  "name": "Senior Project Manager",
  "description": "Senior-level project management role"
}
```

**Success Response** (200 OK):
```json
{
  "id": "clx123...",
  "name": "Senior Project Manager",
  "slug": "project-manager",
  "description": "Senior-level project management role",
  "isSystem": false,
  "isActive": true,
  "updatedAt": "2024-01-15T12:30:00.000Z"
}
```

**Error Responses**:
```json
// 400 - Cannot update system role
{
  "statusCode": 400,
  "message": "Cannot update system role",
  "error": "Bad Request"
}
```

---

### DELETE /roles/:id

Delete role (if no users assigned).

**Access**: Authenticated + `roles.delete` permission (Super Admin only)

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Success Response** (200 OK):
```json
{
  "message": "Role deleted successfully"
}
```

**Error Responses**:
```json
// 400 - System role
{
  "statusCode": 400,
  "message": "Cannot delete system role",
  "error": "Bad Request"
}

// 400 - Has assigned users
{
  "statusCode": 400,
  "message": "Cannot delete role with assigned users",
  "error": "Bad Request"
}
```

---

### POST /roles/:id/permissions

Assign permissions to role.

**Access**: Authenticated + `roles.assign_permissions` permission (Super Admin only)

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Request Body**:
```json
{
  "permissionIds": [
    "clx101perm...",
    "clx102perm...",
    "clx103perm..."
  ]
}
```

**Success Response** (200 OK):
```json
{
  "message": "Permissions assigned successfully",
  "assignedCount": 3
}
```

**Note**: Existing permissions are preserved. This endpoint only adds new permissions.

---

### DELETE /roles/:id/permissions/:permissionId

Remove permission from role.

**Access**: Authenticated + `roles.assign_permissions` permission (Super Admin only)

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Success Response** (200 OK):
```json
{
  "message": "Permission removed successfully"
}
```

**Error Responses**:
```json
// 404 - Permission not assigned
{
  "statusCode": 404,
  "message": "Permission not assigned to this role",
  "error": "Not Found"
}
```

---

## Permission Endpoints

### GET /permissions

List all permissions, optionally grouped by category.

**Access**: Authenticated (all users can view permissions)

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Query Parameters**:
- `groupByCategory` (boolean, default: true) - Group by category

**Success Response** (200 OK) - Grouped:
```json
{
  "user_management": [
    {
      "id": "clx101...",
      "resource": "users",
      "action": "create",
      "category": "user_management",
      "description": "Create new users",
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00.000Z"
    },
    {
      "id": "clx102...",
      "resource": "users",
      "action": "read",
      "category": "user_management",
      "description": "View user details",
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
    // ... more permissions
  ],
  "role_management": [
    // ... permissions
  ],
  "project_management": [
    // ... permissions
  ]
  // ... more categories
}
```

**Success Response** (200 OK) - Flat list:
```json
[
  {
    "id": "clx101...",
    "resource": "users",
    "action": "create",
    "category": "user_management",
    "description": "Create new users",
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
  // ... more permissions
]
```

---

### GET /permissions/:id

Get permission details.

**Access**: Authenticated

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Success Response** (200 OK):
```json
{
  "id": "clx101...",
  "resource": "users",
  "action": "create",
  "category": "user_management",
  "description": "Create new users",
  "isActive": true,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

---

## Audit Log Endpoints

### GET /audit

List audit logs with filtering and pagination.

**Access**: Authenticated + Super Admin only

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Query Parameters**:
- `page` (number, default: 1)
- `limit` (number, default: 50, max: 100)
- `userId` (string, optional) - Filter by user ID
- `action` (string, optional) - Filter by action (e.g., "user.login")
- `resource` (string, optional) - Filter by resource (e.g., "user")
- `startDate` (ISO date, optional) - Filter from date
- `endDate` (ISO date, optional) - Filter to date
- `sortBy` (string, default: 'createdAt')
- `sortOrder` ('asc' | 'desc', default: 'desc')

**Example Request**:
```
GET /audit?page=1&limit=50&userId=clx123&action=user.login&startDate=2024-01-01
```

**Success Response** (200 OK):
```json
{
  "data": [
    {
      "id": "clx123log...",
      "userId": "clx456user...",
      "user": {
        "id": "clx456user...",
        "email": "ahmed.alfarsi@tanseeq.com",
        "firstName": "Ahmed",
        "lastName": "Al-Farsi"
      },
      "action": "user.login",
      "resource": "user",
      "resourceId": "clx456user...",
      "metadata": {
        "deviceInfo": "Chrome on Windows",
        "ipAddress": "192.168.1.100",
        "userAgent": "Mozilla/5.0..."
      },
      "ipAddress": "192.168.1.100",
      "userAgent": "Mozilla/5.0...",
      "createdAt": "2024-01-15T10:30:45.123Z"
    }
    // ... more logs
  ],
  "meta": {
    "page": 1,
    "limit": 50,
    "total": 245,
    "totalPages": 5
  }
}
```

---

### GET /audit/:id

Get specific audit log details.

**Access**: Authenticated + Super Admin only

**Request Headers**:
```
Authorization: Bearer {accessToken}
```

**Success Response** (200 OK):
```json
{
  "id": "clx123log...",
  "userId": "clx456user...",
  "user": {
    "id": "clx456user...",
    "email": "ahmed.alfarsi@tanseeq.com",
    "firstName": "Ahmed",
    "lastName": "Al-Farsi",
    "role": {
      "name": "Project Manager"
    }
  },
  "action": "user.updated",
  "resource": "user",
  "resourceId": "clx789target...",
  "metadata": {
    "changes": {
      "firstName": {
        "old": "Ahmed",
        "new": "Ahmad"
      },
      "roleId": {
        "old": "clx111...",
        "new": "clx222..."
      }
    },
    "performedBy": "clx456user..."
  },
  "ipAddress": "192.168.1.100",
  "userAgent": "Mozilla/5.0...",
  "createdAt": "2024-01-15T11:30:00.000Z"
}
```

---

## Common Response Codes

| Code | Meaning | Description |
|------|---------|-------------|
| 200 | OK | Request succeeded |
| 201 | Created | Resource created successfully |
| 400 | Bad Request | Invalid request body or parameters |
| 401 | Unauthorized | Authentication required or token invalid |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource not found |
| 409 | Conflict | Resource already exists (duplicate) |
| 422 | Unprocessable Entity | Validation error |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server error |

---

## Error Response Format

All error responses follow this format:

```json
{
  "statusCode": 400,
  "message": "Error description" | ["Error 1", "Error 2"],
  "error": "Error Type",
  "timestamp": "2024-01-15T12:00:00.000Z",
  "path": "/api/endpoint"
}
```

**Example Validation Error** (400):
```json
{
  "statusCode": 400,
  "message": [
    "email must be an email",
    "password must be at least 8 characters"
  ],
  "error": "Bad Request"
}
```

---

## Rate Limiting

Rate limiting is enabled to prevent abuse:

**Default Limits**:
- **10 requests per minute** for authentication endpoints (login, register)
- **100 requests per minute** for all other endpoints

**Rate Limit Headers**:
```
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 7
X-RateLimit-Reset: 1642234567
```

**Rate Limit Exceeded Response** (429):
```json
{
  "statusCode": 429,
  "message": "ThrottlerException: Too Many Requests",
  "error": "Too Many Requests"
}
```

---

## Pagination

List endpoints support pagination:

**Query Parameters**:
- `page` (number, default: 1) - Current page
- `limit` (number, default: 10) - Items per page

**Response Meta**:
```json
{
  "data": [...],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "totalPages": 5
  }
}
```

---

## Sorting

List endpoints support sorting:

**Query Parameters**:
- `sortBy` (string) - Field to sort by
- `sortOrder` ('asc' | 'desc') - Sort direction

**Example**:
```
GET /users?sortBy=firstName&sortOrder=asc
```

---

## Filtering

List endpoints support filtering via query parameters:

**Example - User Filtering**:
```
GET /users?roleId=clx123&isActive=true&search=ahmed
```

**Example - Audit Log Filtering**:
```
GET /audit?userId=clx456&action=user.login&startDate=2024-01-01&endDate=2024-01-31
```

---

## Using Swagger UI

### Authenticate

1. Click **Authorize** button (top right)
2. Enter: `Bearer {your-access-token}`
3. Click **Authorize**
4. Click **Close**

Now all requests will include your token.

### Try Endpoints

1. Expand an endpoint (e.g., GET /users)
2. Click **Try it out**
3. Fill in parameters (if any)
4. Click **Execute**
5. View response

---

## cURL Examples

### Login
```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@tanseeq.com","password":"Tanseeq@2024"}'
```

### Get Current User
```bash
curl -X GET http://localhost:8080/auth/me \
  -H "Authorization: Bearer {accessToken}"
```

### List Users
```bash
curl -X GET "http://localhost:8080/users?page=1&limit=10" \
  -H "Authorization: Bearer {accessToken}"
```

### Create User
```bash
curl -X POST http://localhost:8080/users \
  -H "Authorization: Bearer {accessToken}" \
  -H "Content-Type: application/json" \
  -d '{
    "email":"newuser@tanseeq.com",
    "firstName":"New",
    "lastName":"User",
    "roleId":"clx123role",
    "password":"TempPass@123"
  }'
```

### Assign Permissions to Role
```bash
curl -X POST http://localhost:8080/roles/clx123/permissions \
  -H "Authorization: Bearer {accessToken}" \
  -H "Content-Type: application/json" \
  -d '{"permissionIds":["clx456","clx789"]}'
```

---

## Next Steps

- Read [Setup Guide](./06-setup-guide.md) for installation instructions
- Read [Testing Guide](./07-testing.md) for testing procedures
- Read [Frontend Integration](./10-frontend-integration.md) for client-side implementation
