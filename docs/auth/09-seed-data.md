# Seed Data

## Overview

The seed script ([prisma/seed.ts](../../../prisma/seed.ts)) populates the database with initial data required for the authentication system to function. This includes permissions, roles, a super admin account, and 20 mock employee accounts for testing.

## Running the Seed Script

```bash
# Run seed script
npm run prisma:seed

# Or directly with ts-node
npx ts-node prisma/seed.ts
```

**Expected Output**:
```
🌱 Seeding database...
✅ Created 28 permissions
✅ Created 7 roles
✅ Assigned permissions to roles
✅ Created super admin
✅ Created 20 mock employees
🌱 Seeding completed successfully!
```

---

## Permissions (28 Total)

### User Management (5 permissions)

| Permission | Resource | Action | Description |
|------------|----------|--------|-------------|
| users.create | users | create | Create new users |
| users.read | users | read | View user details |
| users.update | users | update | Update user information |
| users.delete | users | delete | Deactivate users |
| users.activate | users | activate | Reactivate users |

---

### Role Management (5 permissions)

| Permission | Resource | Action | Description |
|------------|----------|--------|-------------|
| roles.create | roles | create | Create new roles |
| roles.read | roles | read | View role details |
| roles.update | roles | update | Update role information |
| roles.delete | roles | delete | Delete roles |
| roles.assign_permissions | roles | assign_permissions | Assign/remove permissions from roles |

---

### Project Management (5 permissions)

| Permission | Resource | Action | Description |
|------------|----------|--------|-------------|
| projects.create | projects | create | Create new projects |
| projects.read | projects | read | View project details |
| projects.update | projects | update | Update project information |
| projects.delete | projects | delete | Delete projects |
| projects.assign_resources | projects | assign_resources | Assign labour and plant to projects |

---

### DSD Management (5 permissions)

| Permission | Resource | Action | Description |
|------------|----------|--------|-------------|
| dsd.create | dsd | create | Create daily site diary entries |
| dsd.read | dsd | read | View DSD entries |
| dsd.update | dsd | update | Update DSD entries |
| dsd.approve | dsd | approve | Approve DSD entries |
| dsd.reject | dsd | reject | Reject DSD entries |

---

### Resource Management (3 permissions)

| Permission | Resource | Action | Description |
|------------|----------|--------|-------------|
| resources.assign_labour | resources | assign_labour | Assign labour to projects |
| resources.assign_plant | resources | assign_plant | Assign plant/equipment to projects |
| resources.view | resources | view | View resource assignments |

---

### Reporting (5 permissions)

| Permission | Resource | Action | Description |
|------------|----------|--------|-------------|
| reports.view_all | reports | view_all | View all reports (executive level) |
| reports.view_own | reports | view_own | View own reports |
| reports.export | reports | export | Export reports to PDF/Excel |
| reports.productivity | reports | productivity | View productivity reports |
| reports.cost | reports | cost | View cost reports |

---

## Roles (7 System Roles)

### 1. Super Admin

**Description**: System administrator with full access to all features and data.

**Permissions**: ALL (via `isSuperAdmin` flag, not individual permissions)

**Use Case**: System administration, user management, role management

**User Count**: 1 (admin@tanseeq.com)

---

### 2. Executive

**Description**: Executive-level access with read-only permissions for strategic oversight.

**Permissions** (5):
- `projects.read` - View all projects
- `reports.view_all` - View all reports
- `reports.export` - Export reports
- `reports.productivity` - View productivity reports
- `reports.cost` - View cost reports

**Use Case**: Strategic planning, high-level reporting, business intelligence

**User Count**: 1 (Ahmed Al-Farsi)

---

### 3. Project Manager

**Description**: Full project management capabilities including DSD approval and resource assignment.

**Permissions** (15):

**Project Management**:
- `projects.create`
- `projects.read`
- `projects.update`
- `projects.delete`
- `projects.assign_resources`

**DSD Management**:
- `dsd.read`
- `dsd.approve`
- `dsd.reject`

**Resource Management**:
- `resources.assign_labour`
- `resources.assign_plant`
- `resources.view`

**Reporting**:
- `reports.view_all`
- `reports.export`
- `reports.productivity`
- `reports.cost`

**Use Case**: Project oversight, resource allocation, DSD approval

**User Count**: 3 (Fatima Al-Harthy, Saeed Al-Hashmi, Maryam Al-Kindi)

---

### 4. Quantity Surveyor

**Description**: Manages BOQ (Bill of Quantities) and cost-related functions.

**Permissions** (5):
- `projects.read` - View project details
- `dsd.read` - View DSD entries
- `reports.view_all` - View all reports
- `reports.export` - Export reports
- `reports.cost` - View cost reports

**Use Case**: Cost management, BOQ management, financial reporting

**User Count**: 3 (Mohammed Al-Busaidi, Noor Al-Lawati, Yusuf Al-Zadjali)

---

### 5. Site Engineer

**Description**: Technical oversight of site operations, DSD management.

**Permissions** (5):
- `projects.read` - View project details
- `dsd.create` - Create DSD entries
- `dsd.read` - View DSD entries
- `dsd.update` - Update DSD entries
- `resources.view` - View resource assignments
- `reports.view_own` - View own reports

**Use Case**: Site documentation, technical supervision, DSD creation

**User Count**: 4 (Salim Al-Balushi, Huda Al-Hinai, Tariq Al-Siyabi, Layla Al-Mughairi)

---

### 6. Foreman

**Description**: On-site supervision, DSD creation, labour assignment.

**Permissions** (5):
- `dsd.create` - Create DSD entries
- `dsd.read` - View DSD entries
- `dsd.update` - Update DSD entries
- `resources.assign_labour` - Assign labour
- `resources.view` - View resource assignments
- `reports.view_own` - View own reports

**Use Case**: Daily site operations, labour management, work progress tracking

**User Count**: 6 (Khalid Al-Mamari, Amina Al-Rashdi, Ali Al-Habsi, Noura Al-Ajmi, Hamad Al-Shukri, Mariam Al-Wahaibi)

---

### 7. Timekeeper

**Description**: Time tracking and resource viewing for attendance management.

**Permissions** (2):
- `resources.view` - View resource assignments
- `reports.view_own` - View own reports

**Use Case**: Time tracking, attendance management

**User Count**: 3 (Rashid Al-Rawahi, Fatma Al-Ghafri, Said Al-Maani)

---

## Super Admin Account

**Email**: admin@tanseeq.com
**Password**: Tanseeq@2024
**First Name**: Super
**Last Name**: Admin
**Role**: Super Admin
**isSuperAdmin**: true
**isActive**: true
**mustChangePassword**: true

**Important Notes**:
- ⚠️ Change password immediately after first login
- ⚠️ This is the only super admin account created by seed
- ⚠️ Additional super admins should be created manually
- ⚠️ Use strong password in production

---

## Mock Employees (20 Accounts)

All mock employees use **Omani names** and follow this pattern:
- Email: `firstname.lastname@tanseeq.com`
- Password: `Tanseeq@2024` (all accounts)
- Employee IDs: `EMP001` through `EMP020`
- All have `mustChangePassword: true`

### Executive (1)

| Name | Email | Employee ID | Role |
|------|-------|-------------|------|
| Ahmed Al-Farsi | ahmed.alfarsi@tanseeq.com | EMP001 | Executive |

---

### Project Managers (3)

| Name | Email | Employee ID | Role |
|------|-------|-------------|------|
| Fatima Al-Harthy | fatima.alharthy@tanseeq.com | EMP002 | Project Manager |
| Saeed Al-Hashmi | saeed.alhashmi@tanseeq.com | EMP003 | Project Manager |
| Maryam Al-Kindi | maryam.alkindi@tanseeq.com | EMP004 | Project Manager |

---

### Quantity Surveyors (3)

| Name | Email | Employee ID | Role |
|------|-------|-------------|------|
| Mohammed Al-Busaidi | mohammed.albusaidi@tanseeq.com | EMP005 | Quantity Surveyor |
| Noor Al-Lawati | noor.allawati@tanseeq.com | EMP006 | Quantity Surveyor |
| Yusuf Al-Zadjali | yusuf.alzadjali@tanseeq.com | EMP007 | Quantity Surveyor |

---

### Site Engineers (4)

| Name | Email | Employee ID | Role |
|------|-------|-------------|------|
| Salim Al-Balushi | salim.albalushi@tanseeq.com | EMP008 | Site Engineer |
| Huda Al-Hinai | huda.alhinai@tanseeq.com | EMP009 | Site Engineer |
| Tariq Al-Siyabi | tariq.alsiyabi@tanseeq.com | EMP010 | Site Engineer |
| Layla Al-Mughairi | layla.almughairi@tanseeq.com | EMP011 | Site Engineer |

---

### Foremen (6)

| Name | Email | Employee ID | Role |
|------|-------|-------------|------|
| Khalid Al-Mamari | khalid.almamari@tanseeq.com | EMP012 | Foreman |
| Amina Al-Rashdi | amina.alrashdi@tanseeq.com | EMP013 | Foreman |
| Ali Al-Habsi | ali.alhabsi@tanseeq.com | EMP014 | Foreman |
| Noura Al-Ajmi | noura.alajmi@tanseeq.com | EMP015 | Foreman |
| Hamad Al-Shukri | hamad.alshukri@tanseeq.com | EMP016 | Foreman |
| Mariam Al-Wahaibi | mariam.alwahaibi@tanseeq.com | EMP017 | Foreman |

---

### Timekeepers (3)

| Name | Email | Employee ID | Role |
|------|-------|-------------|------|
| Rashid Al-Rawahi | rashid.alrawahi@tanseeq.com | EMP018 | Timekeeper |
| Fatma Al-Ghafri | fatma.alghafri@tanseeq.com | EMP019 | Timekeeper |
| Said Al-Maani | said.almaani@tanseeq.com | EMP020 | Timekeeper |

---

## Seed Script Implementation

### Key Features

1. **Idempotent**: Can be run multiple times without creating duplicates
2. **Transaction-based**: All-or-nothing approach for data consistency
3. **Error handling**: Graceful failure with detailed error messages
4. **Progress logging**: Shows progress during seeding

### Code Structure

```typescript
// prisma/seed.ts

// 1. Initialize Prisma Client
const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// 2. Create Permissions
const permissions = [
  // User Management
  { resource: 'users', action: 'create', category: 'user_management', description: '...' },
  // ... 27 more permissions
];

for (const perm of permissions) {
  await prisma.permission.upsert({
    where: { resource_action: { resource: perm.resource, action: perm.action } },
    update: {},
    create: perm,
  });
}

// 3. Create Roles
const roles = [
  { name: 'Super Admin', slug: 'super-admin', isSystem: true, description: '...' },
  // ... 6 more roles
];

for (const role of roles) {
  await prisma.role.upsert({
    where: { slug: role.slug },
    update: {},
    create: role,
  });
}

// 4. Assign Permissions to Roles
// ... role-permission mappings

// 5. Create Super Admin
await prisma.user.upsert({
  where: { email: 'admin@tanseeq.com' },
  update: {},
  create: {
    email: 'admin@tanseeq.com',
    password: await bcrypt.hash('Tanseeq@2024', 12),
    firstName: 'Super',
    lastName: 'Admin',
    roleId: superAdminRole.id,
    isSuperAdmin: true,
    mustChangePassword: true,
  },
});

// 6. Create Mock Employees
const employees = [
  { firstName: 'Ahmed', lastName: 'Al-Farsi', role: 'executive', empId: 'EMP001' },
  // ... 19 more employees
];

for (const emp of employees) {
  await prisma.user.upsert({
    where: { email: `${emp.firstName.toLowerCase()}.${emp.lastName.toLowerCase()}@tanseeq.com` },
    update: {},
    create: {
      email: `${emp.firstName.toLowerCase()}.${emp.lastName.toLowerCase()}@tanseeq.com`,
      password: await bcrypt.hash('Tanseeq@2024', 12),
      firstName: emp.firstName,
      lastName: emp.lastName,
      employeeId: emp.empId,
      roleId: roles[emp.role].id,
      mustChangePassword: true,
    },
  });
}
```

---

## Customizing Seed Data

### Adding New Permissions

Edit `prisma/seed.ts`:

```typescript
const permissions = [
  // ... existing permissions
  {
    resource: 'new_resource',
    action: 'new_action',
    category: 'new_category',
    description: 'Description of permission',
  },
];
```

Then run:
```bash
npm run prisma:seed
```

---

### Adding New Roles

```typescript
const roles = [
  // ... existing roles
  {
    name: 'Custom Role',
    slug: 'custom-role',
    description: 'Custom role description',
    isSystem: false, // Set true to prevent deletion
  },
];
```

---

### Assigning Permissions to Roles

```typescript
// Define permission mapping
const rolePermissions = {
  'custom-role': [
    'users.read',
    'projects.read',
    'reports.view_own',
  ],
};

// Assign permissions
for (const [roleSlug, permissionNames] of Object.entries(rolePermissions)) {
  const role = await prisma.role.findUnique({ where: { slug: roleSlug } });

  for (const permName of permissionNames) {
    const [resource, action] = permName.split('.');
    const permission = await prisma.permission.findUnique({
      where: { resource_action: { resource, action } },
    });

    await prisma.rolePermission.create({
      data: {
        roleId: role.id,
        permissionId: permission.id,
      },
    });
  }
}
```

---

### Adding More Employees

```typescript
const additionalEmployees = [
  {
    firstName: 'Omar',
    lastName: 'Al-Habsi',
    role: 'foreman',
    empId: 'EMP021',
  },
  // ... more employees
];
```

---

## Database State After Seeding

### Table Counts

| Table | Count | Description |
|-------|-------|-------------|
| users | 21 | 1 super admin + 20 employees |
| roles | 7 | 7 system roles |
| permissions | 28 | 28 permissions across 6 categories |
| role_permissions | 100+ | Permission assignments to roles |
| refresh_tokens | 0 | Empty (created on login) |
| user_sessions | 0 | Empty (created on login) |
| audit_logs | 0 | Empty (created on actions) |

---

## Verifying Seed Data

### Using Prisma Studio

```bash
npm run prisma:studio
```

Open http://localhost:5555 and verify:

1. **Users Table**: 21 users (1 super admin + 20 employees)
2. **Roles Table**: 7 roles (all with `isSystem: true`)
3. **Permissions Table**: 28 permissions
4. **RolePermissions Table**: Multiple permission assignments

---

### Using API

```bash
# Login as super admin
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@tanseeq.com","password":"Tanseeq@2024"}'

# List all users
curl -X GET http://localhost:8080/users \
  -H "Authorization: Bearer {accessToken}"

# List all roles
curl -X GET http://localhost:8080/roles \
  -H "Authorization: Bearer {accessToken}"

# List all permissions
curl -X GET http://localhost:8080/permissions \
  -H "Authorization: Bearer {accessToken}"
```

---

## Re-seeding Database

### Development

```bash
# Reset database and re-seed (WARNING: Deletes all data)
npx prisma migrate reset

# Or manually
npm run prisma:migrate:dev
npm run prisma:seed
```

### Production

**⚠️ WARNING**: Never reset production database!

To add new seed data to production:
1. Create migration for new data
2. Write data migration script
3. Test in staging first
4. Apply to production carefully

---

## Troubleshooting Seed Issues

### Issue: Seed fails with "unique constraint violation"

**Cause**: Data already exists (email, employeeId, or role slug)

**Solution**:
1. Check existing data in Prisma Studio
2. Delete conflicting records, or
3. Update seed script to use different values

---

### Issue: Bcrypt hashing is slow

**Cause**: High salt rounds (12) is computationally expensive

**Solution**:
- This is expected behavior (security feature)
- For development only, you can temporarily reduce to 10 rounds
- Never reduce in production

---

### Issue: Permissions not assigned to roles

**Cause**: Role or permission not found during assignment

**Solution**:
1. Ensure permissions are created before role assignment
2. Check for typos in permission names
3. Verify role slugs match

---

## Best Practices

### Development

- ✅ Run seed after each database reset
- ✅ Keep seed data consistent across team
- ✅ Use realistic test data (Omani names)
- ✅ Test with different user roles
- ❌ Don't use production data in seed

### Production

- ✅ Create super admin manually (not via seed)
- ✅ Use strong, unique passwords
- ✅ Delete or deactivate seed accounts
- ✅ Create real users via admin panel
- ❌ Don't use seed passwords in production
- ❌ Don't expose default credentials

---

## Future Enhancements

### Planned Additions

1. **HRworks Integration**
   - Replace mock employees with real data from HRworks API
   - Sync employee data periodically
   - Auto-create accounts for new employees

2. **Custom Seed Profiles**
   - Development profile (20 mock users)
   - Testing profile (minimal data for unit tests)
   - Demo profile (realistic data for demos)

3. **Seed Data Generator**
   - CLI tool to generate custom seed data
   - Configurable number of users per role
   - Random but realistic data generation

---

## Related Files

- **Seed Script**: [prisma/seed.ts](../../../prisma/seed.ts)
- **Prisma Schema**: [prisma/schema.prisma](../../../prisma/schema.prisma)
- **Package.json**: Seed command configuration

---

## Next Steps

- Read [Frontend Integration](./10-frontend-integration.md) to integrate with frontend applications
- Read [Testing Guide](./07-testing.md) to test with seeded accounts
- Customize seed data for your specific needs
- Plan HRworks integration for production
