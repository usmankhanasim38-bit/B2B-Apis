# Authorization System

## Overview

The Tanseeq authorization system uses **CASL (Code Access Security Language)** for flexible, fine-grained permission control. CASL provides:

- **Dynamic permissions**: Permissions loaded from database, not hardcoded
- **Conditional permissions**: Optional conditions for resource-level access (e.g., "can update own projects")
- **Type-safe**: Full TypeScript support
- **Flexible**: Easy to extend with new resources and actions

## CASL Architecture

### Key Components

1. **CaslAbilityFactory**: Creates ability objects from user permissions
2. **PermissionsGuard**: Checks permissions before route access
3. **@RequirePermissions()**: Decorator to declare required permissions
4. **Ability Types**: TypeScript types for resources and actions

---

## Permission Model

### Permission Structure

Each permission consists of:
- **resource**: The entity type (e.g., "users", "projects", "dsd")
- **action**: The operation (e.g., "create", "read", "update", "delete")
- **category**: Grouping for UI display (e.g., "user_management")
- **conditions**: Optional JSON for conditional access (future)

### Example Permissions

```typescript
// User Management
{ resource: "users", action: "create", category: "user_management" }
{ resource: "users", action: "read", category: "user_management" }
{ resource: "users", action: "update", category: "user_management" }
{ resource: "users", action: "delete", category: "user_management" }

// Role Management
{ resource: "roles", action: "create", category: "role_management" }
{ resource: "roles", action: "assign_permissions", category: "role_management" }

// Project Management
{ resource: "projects", action: "create", category: "project_management" }
{ resource: "projects", action: "assign_resources", category: "project_management" }

// DSD Management
{ resource: "dsd", action: "create", category: "dsd_management" }
{ resource: "dsd", action: "approve", category: "dsd_management" }
```

### All 28 Permissions

#### User Management (5 permissions)
- `users.create` - Create new users
- `users.read` - View user details
- `users.update` - Update user information
- `users.delete` - Deactivate users
- `users.activate` - Reactivate users

#### Role Management (5 permissions)
- `roles.create` - Create new roles
- `roles.read` - View role details
- `roles.update` - Update role information
- `roles.delete` - Delete roles
- `roles.assign_permissions` - Assign/remove permissions from roles

#### Project Management (5 permissions)
- `projects.create` - Create new projects
- `projects.read` - View project details
- `projects.update` - Update project information
- `projects.delete` - Delete projects
- `projects.assign_resources` - Assign labour and plant to projects

#### DSD Management (5 permissions)
- `dsd.create` - Create daily site diary entries
- `dsd.read` - View DSD entries
- `dsd.update` - Update DSD entries
- `dsd.approve` - Approve DSD entries
- `dsd.reject` - Reject DSD entries

#### Resource Management (3 permissions)
- `resources.assign_labour` - Assign labour to projects
- `resources.assign_plant` - Assign plant/equipment to projects
- `resources.view` - View resource assignments

#### Reporting (5 permissions)
- `reports.view_all` - View all reports (executive level)
- `reports.view_own` - View own reports
- `reports.export` - Export reports to PDF/Excel
- `reports.productivity` - View productivity reports
- `reports.cost` - View cost reports

---

## Role-Permission Mapping

### Default Role Assignments

#### 1. Super Admin
- **Permissions**: ALL (managed via `isSuperAdmin` flag, not individual permissions)
- **Description**: Full system access, can manage users, roles, and all resources

#### 2. Executive
- **Permissions**:
  - `projects.read`
  - `reports.view_all`
  - `reports.export`
  - `reports.productivity`
  - `reports.cost`
- **Description**: Read-only access to projects and comprehensive reporting

#### 3. Project Manager
- **Permissions**:
  - `projects.create`, `projects.read`, `projects.update`, `projects.delete`, `projects.assign_resources`
  - `dsd.read`, `dsd.approve`, `dsd.reject`
  - `resources.assign_labour`, `resources.assign_plant`, `resources.view`
  - `reports.view_all`, `reports.export`
- **Description**: Full project management, DSD approval, resource assignment, reporting

#### 4. Quantity Surveyor
- **Permissions**:
  - `projects.read`
  - `dsd.read`
  - `reports.view_all`, `reports.export`, `reports.cost`
- **Description**: View projects and DSDs, comprehensive cost reporting

#### 5. Site Engineer
- **Permissions**:
  - `projects.read`
  - `dsd.create`, `dsd.read`, `dsd.update`
  - `resources.view`
  - `reports.view_own`
- **Description**: Create and manage DSDs, view assigned resources

#### 6. Foreman
- **Permissions**:
  - `dsd.create`, `dsd.read`, `dsd.update`
  - `resources.assign_labour`, `resources.view`
  - `reports.view_own`
- **Description**: Create DSDs, assign labour, view own reports

#### 7. Timekeeper
- **Permissions**:
  - `resources.view`
  - `reports.view_own`
- **Description**: View resources and own reports (time tracking focused)

---

## CASL Implementation

### Ability Types

[src/casl/types/subjects.types.ts](../../../src/casl/types/subjects.types.ts):

```typescript
// Define all possible actions
export type Actions =
  | 'manage'  // Special action: all actions
  | 'create'
  | 'read'
  | 'update'
  | 'delete'
  | 'activate'
  | 'assign_permissions'
  | 'assign_resources'
  | 'approve'
  | 'reject'
  | 'assign_labour'
  | 'assign_plant'
  | 'view'
  | 'view_all'
  | 'view_own'
  | 'export'
  | 'productivity'
  | 'cost';

// Define all possible subjects (resources)
export type Subjects =
  | 'all'  // Special subject: all resources
  | 'users'
  | 'roles'
  | 'permissions'
  | 'projects'
  | 'dsd'
  | 'resources'
  | 'reports';
```

[src/casl/types/ability.types.ts](../../../src/casl/types/ability.types.ts):

```typescript
import { PureAbility } from '@casl/ability';
import { Actions, Subjects } from './subjects.types';

// Define ability type: user can perform Actions on Subjects
export type AppAbility = PureAbility<[Actions, Subjects]>;
```

### Ability Factory

[src/casl/casl-ability.factory.ts](../../../src/casl/casl-ability.factory.ts):

```typescript
import { Injectable } from '@nestjs/common';
import {
  AbilityBuilder,
  AbilityClass,
  ExtractSubjectType,
  PureAbility,
} from '@casl/ability';
import { User, Role, RolePermission, Permission } from '@prisma/client';
import { AppAbility } from './types/ability.types';
import { Actions, Subjects } from './types/subjects.types';

export type UserWithPermissions = User & {
  role: Role & {
    permissions: (RolePermission & {
      permission: Permission;
    })[];
  };
};

@Injectable()
export class CaslAbilityFactory {
  createForUser(user: UserWithPermissions): AppAbility {
    const { can, build } = new AbilityBuilder<AppAbility>(
      PureAbility as AbilityClass<AppAbility>,
    );

    // Super admin has all permissions
    if (user.isSuperAdmin) {
      can('manage', 'all');
      return build();
    }

    // Build permissions from role
    user.role.permissions.forEach((rp) => {
      const { resource, action } = rp.permission;

      if (!rp.permission.isActive) {
        return; // Skip inactive permissions
      }

      if (rp.conditions) {
        // Conditional permissions (e.g., can update only own DSDs)
        can(
          action as Actions,
          resource as Subjects,
          rp.conditions as Record<string, unknown>,
        );
      } else {
        // Unconditional permissions
        can(action as Actions, resource as Subjects);
      }
    });

    return build();
  }
}
```

**Key Points**:
- Super admins get `can('manage', 'all')` which grants all permissions
- Regular users get permissions based on their role
- Inactive permissions are skipped
- Conditional permissions support future features (e.g., "can update own resources")

---

## Permissions Guard

### Guard Implementation

[src/auth/guards/permissions.guard.ts](../../../src/auth/guards/permissions.guard.ts):

```typescript
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CaslAbilityFactory } from '../../casl/casl-ability.factory';
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private caslAbilityFactory: CaslAbilityFactory,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Get required permissions from decorator
    const requiredPermissions = this.reflector.getAllAndOverride<
      { resource: string; action: string }[]
    >(PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true; // No specific permissions required
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Create ability for user
    const ability = this.caslAbilityFactory.createForUser(user);

    // Check all required permissions
    for (const permission of requiredPermissions) {
      if (!ability.can(permission.action as any, permission.resource as any)) {
        throw new ForbiddenException(
          `Insufficient permissions: ${permission.action} on ${permission.resource}`,
        );
      }
    }

    return true;
  }
}
```

### @RequirePermissions() Decorator

[src/auth/decorators/require-permissions.decorator.ts](../../../src/auth/decorators/require-permissions.decorator.ts):

```typescript
import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';

export const RequirePermissions = (
  ...permissions: { resource: string; action: string }[]
) => SetMetadata(PERMISSIONS_KEY, permissions);
```

---

## Usage in Controllers

### Example: User Management

[src/users/users.controller.ts](../../../src/users/users.controller.ts):

```typescript
import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UsersService } from './users.service';
import { CreateUserDto, UpdateUserDto, UserQueryDto } from './dto';
import type { User } from '@prisma/client';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Create user - requires 'users.create' permission
  @UseGuards(PermissionsGuard)
  @RequirePermissions({ resource: 'users', action: 'create' })
  @Post()
  async create(
    @Body() createUserDto: CreateUserDto,
    @CurrentUser() user: User,
  ) {
    return this.usersService.create(createUserDto, user.id);
  }

  // List users - requires 'users.read' permission
  @UseGuards(PermissionsGuard)
  @RequirePermissions({ resource: 'users', action: 'read' })
  @Get()
  async findAll(@Query() query: UserQueryDto) {
    return this.usersService.findAll(query);
  }

  // Get user by ID - requires 'users.read' permission
  @UseGuards(PermissionsGuard)
  @RequirePermissions({ resource: 'users', action: 'read' })
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  // Update user - requires 'users.update' permission
  @UseGuards(PermissionsGuard)
  @RequirePermissions({ resource: 'users', action: 'update' })
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser() user: User,
  ) {
    return this.usersService.update(id, updateUserDto, user.id);
  }

  // Delete (deactivate) user - requires 'users.delete' permission
  @UseGuards(PermissionsGuard)
  @RequirePermissions({ resource: 'users', action: 'delete' })
  @Delete(':id')
  async remove(@Param('id') id: string, @CurrentUser() user: User) {
    return this.usersService.remove(id, user.id);
  }

  // Activate user - requires 'users.activate' permission
  @UseGuards(PermissionsGuard)
  @RequirePermissions({ resource: 'users', action: 'activate' })
  @Patch(':id/activate')
  async activate(@Param('id') id: string, @CurrentUser() user: User) {
    return this.usersService.activate(id, user.id);
  }
}
```

### Example: Multiple Permissions

For endpoints requiring multiple permissions:

```typescript
@UseGuards(PermissionsGuard)
@RequirePermissions(
  { resource: 'projects', action: 'read' },
  { resource: 'reports', action: 'view_all' }
)
@Get('project-reports')
async getProjectReports() {
  // User needs both 'projects.read' AND 'reports.view_all'
  return this.reportsService.getProjectReports();
}
```

---

## Authorization Flow

### Step-by-Step Process

1. **User makes request** to protected endpoint with JWT Bearer token

2. **JwtAuthGuard** validates token and loads user with permissions:
   ```typescript
   const user = await prisma.user.findUnique({
     where: { id: payload.sub },
     include: {
       role: {
         include: {
           permissions: {
             include: { permission: true }
           }
         }
       }
     }
   });
   ```

3. **PermissionsGuard** reads required permissions from decorator:
   ```typescript
   const requiredPermissions = reflector.get(PERMISSIONS_KEY, context.getHandler());
   // e.g., [{ resource: 'users', action: 'create' }]
   ```

4. **CaslAbilityFactory** creates ability from user's permissions:
   ```typescript
   const ability = caslAbilityFactory.createForUser(user);
   ```

5. **Guard checks permissions** using CASL:
   ```typescript
   if (!ability.can('create', 'users')) {
     throw new ForbiddenException('Insufficient permissions');
   }
   ```

6. **Request proceeds** if authorized, returns 403 if not

---

## Checking Permissions in Services

Sometimes you need to check permissions in service logic (not just guards):

```typescript
import { ForbiddenException } from '@nestjs/common';
import { CaslAbilityFactory } from '../casl/casl-ability.factory';

@Injectable()
export class ProjectsService {
  constructor(
    private prisma: PrismaService,
    private caslAbilityFactory: CaslAbilityFactory,
  ) {}

  async updateProject(projectId: string, data: UpdateProjectDto, user: UserWithPermissions) {
    // Get project
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    // Create ability
    const ability = this.caslAbilityFactory.createForUser(user);

    // Check permission (including conditional)
    if (!ability.can('update', 'projects')) {
      throw new ForbiddenException('Cannot update projects');
    }

    // Additional logic: can only update own projects (future)
    if (!user.isSuperAdmin && project.managerId !== user.id) {
      throw new ForbiddenException('Can only update own projects');
    }

    // Proceed with update
    return this.prisma.project.update({
      where: { id: projectId },
      data,
    });
  }
}
```

---

## Conditional Permissions (Future)

CASL supports conditional permissions for fine-grained access control. While not currently used, the schema supports it:

### Example Use Cases

#### 1. Resource Ownership

```typescript
// In RolePermission.conditions
{
  "createdById": "${user.id}"  // Can only update own resources
}

// Usage in service
const ability = this.caslAbilityFactory.createForUser(user);
ability.can('update', subject('Project', project));  // Checks conditions
```

#### 2. Field-Level Access

```typescript
// Can read all project fields except financial data
can('read', 'Project', ['name', 'description', 'status']);
cannot('read', 'Project', ['budget', 'actualCost']);
```

#### 3. Status-Based Access

```typescript
// Can only approve pending DSDs
{
  "status": "pending"
}
```

#### 4. Region-Based Access

```typescript
// Can only manage projects in assigned regions
{
  "region": { "$in": user.assignedRegions }
}
```

### Implementation (Future)

To implement conditional permissions:

1. **Update RolePermission conditions** via admin UI or API
2. **Use subject() helper** in CASL checks:
   ```typescript
   import { subject } from '@casl/ability';

   const project = await this.prisma.project.findUnique({ where: { id } });
   if (!ability.can('update', subject('Project', project))) {
     throw new ForbiddenException();
   }
   ```

3. **Define subject type** in CASL types:
   ```typescript
   type Subjects =
     | 'all'
     | Project  // Use Prisma model type
     | 'projects';
   ```

---

## Dynamic Permission Management

### Creating Custom Roles

Super admin can create custom roles and assign permissions dynamically:

```typescript
// POST /roles
{
  "name": "Site Supervisor",
  "slug": "site-supervisor",
  "description": "Supervises site operations"
}

// POST /roles/:id/permissions
{
  "permissionIds": [
    "perm-dsd-create",
    "perm-dsd-read",
    "perm-dsd-update",
    "perm-resources-view"
  ]
}
```

### Assigning Permissions to Existing Roles

```typescript
// POST /roles/:roleId/permissions
{
  "permissionIds": [
    "perm-new-feature"
  ]
}

// DELETE /roles/:roleId/permissions/:permissionId
// Removes permission from role
```

### Creating Users with Custom Roles

```typescript
// POST /users
{
  "email": "supervisor@tanseeq.com",
  "firstName": "Ahmed",
  "lastName": "Al-Balushi",
  "roleId": "custom-role-id",  // Assign custom role
  "password": "TempPass@123"
}
```

---

## Permission Categories (For UI Grouping)

Permissions are grouped by category for better UI/UX:

```typescript
export const PERMISSION_CATEGORIES = {
  user_management: 'User Management',
  role_management: 'Role & Permission Management',
  project_management: 'Project Management',
  dsd_management: 'Daily Site Diary Management',
  resource_management: 'Resource Management',
  reporting: 'Reporting & Analytics',
};

// Example: List permissions grouped by category
GET /permissions
{
  "user_management": [
    { "id": "...", "resource": "users", "action": "create", "description": "..." },
    { "id": "...", "resource": "users", "action": "read", "description": "..." },
    // ...
  ],
  "role_management": [
    // ...
  ],
  // ...
}
```

---

## Testing Authorization

### Testing with Different Roles

```bash
# Login as Super Admin
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@tanseeq.com","password":"Tanseeq@2024"}'
# Save accessToken

# Try to create user (should succeed)
curl -X POST http://localhost:8080/users \
  -H "Authorization: Bearer {accessToken}" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com",...}'

# Login as Foreman
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"foreman@tanseeq.com","password":"Tanseeq@2024"}'
# Save accessToken

# Try to create user (should fail with 403)
curl -X POST http://localhost:8080/users \
  -H "Authorization: Bearer {accessToken}" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com",...}'
```

### Expected Responses

**Success (200/201)**:
```json
{
  "id": "clx123...",
  "email": "test@example.com",
  // ... user data
}
```

**Forbidden (403)**:
```json
{
  "statusCode": 403,
  "message": "Insufficient permissions: create on users",
  "error": "Forbidden"
}
```

---

## Error Handling

### Authorization Errors

| Status Code | Message | Cause |
|-------------|---------|-------|
| 403 | Insufficient permissions: {action} on {resource} | User lacks required permission |
| 403 | User not authenticated | No user in request (JWT guard should catch this) |
| 403 | Cannot update own role | Business rule violation |
| 403 | Can only update own resources | Conditional permission failure |

### Logging Permission Denials

[src/audit/audit.service.ts](../../../src/audit/audit.service.ts):

```typescript
async logPermissionDenied(
  userId: string,
  resource: string,
  action: string,
  resourceId?: string,
  ipAddress?: string,
  userAgent?: string,
) {
  await this.prisma.auditLog.create({
    data: {
      userId,
      action: 'permission.denied',
      resource,
      resourceId,
      metadata: {
        attemptedAction: action,
        requiredPermission: `${resource}.${action}`,
      } as any,
      ipAddress,
      userAgent,
    },
  }).catch((error) => {
    // Non-blocking error handling
    console.error('Failed to log permission denial:', error);
  });
}
```

---

## Best Practices

### 1. Guard Placement
✅ Use `@UseGuards(PermissionsGuard)` on controller methods, not classes
✅ Apply guards to specific endpoints that need permission checks
✅ Don't apply permission guard to public routes

### 2. Permission Granularity
✅ Create specific permissions for each action (create, read, update, delete)
✅ Avoid overly broad permissions like "users.manage"
✅ Use descriptive action names (e.g., "assign_permissions", not "modify")

### 3. Super Admin Handling
✅ Use `isSuperAdmin` flag for bypass logic, not a "super_admin" role
✅ Super admin checks should be explicit: `if (user.isSuperAdmin)`
✅ Don't assign individual permissions to super admin

### 4. Permission Naming
✅ Use format: `{resource}.{action}` (e.g., "users.create")
✅ Use lowercase with underscores for actions (e.g., "assign_permissions")
✅ Use plural for resources (e.g., "users", "projects")

### 5. Error Messages
✅ Provide clear error messages indicating missing permission
✅ Don't expose sensitive information in error messages
✅ Log permission denials for security monitoring

### 6. Performance
✅ Load permissions once per request (done in JWT strategy)
✅ Cache ability objects if same user accessed multiple times (future)
✅ Use database indexes for permission queries

---

## Common Issues & Solutions

### Issue: Permission changes not reflected
**Solution**: JWT contains role ID, not permissions. User must logout/login or refresh token after role changes.

### Issue: Super admin denied access
**Solution**: Check `isSuperAdmin` flag is true and ability factory returns `can('manage', 'all')`.

### Issue: Permission guard not applied
**Solution**: Ensure guard is registered and `@UseGuards(PermissionsGuard)` is present on route.

### Issue: Complex permission requirements
**Solution**: Use multiple `@RequirePermissions()` entries or implement custom logic in service.

---

## Future Enhancements

### Planned Features

1. **Conditional Permissions**: Implement resource-level access control
2. **Field-Level Permissions**: Using CASL's field-level authorization
3. **Permission Templates**: Pre-defined permission sets for common scenarios
4. **Permission Inheritance**: Child resources inherit parent permissions
5. **Temporary Permissions**: Time-limited access for specific resources
6. **Permission Delegation**: Allow users to delegate permissions temporarily
7. **Audit Permission Changes**: Track who added/removed permissions
8. **Permission Analytics**: Report on permission usage and access patterns

---

## References

- [CASL Documentation](https://casl.js.org/v6/en/)
- [CASL with Prisma](https://casl.js.org/v6/en/package/casl-prisma)
- [NestJS Guards](https://docs.nestjs.com/guards)
- [OWASP Access Control Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)

---

## Next Steps

- Read [API Endpoints](./05-api-endpoints.md) for complete API documentation
- Read [Testing Guide](./07-testing.md) for testing authorization scenarios
- Read [Frontend Integration](./10-frontend-integration.md) for handling permissions in UI
