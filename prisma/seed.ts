import { PrismaClient, Permission, Role } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';

interface RolesResult {
  superAdminRole: Role;
  executiveRole: Role;
  projectManagerRole: Role;
  quantitySurveyorRole: Role;
  siteEngineerRole: Role;
  foremanRole: Role;
  timekeeperRole: Role;
}

// Load environment variables
const envFile = `${process.env.NODE_ENV || 'development'}.env`;
dotenv.config({ path: envFile });

// Initialize Prisma with adapter
const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({ adapter });

const SALT_ROUNDS = 12;

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

async function createPermissions() {
  console.log('Creating permissions...');

  const permissions = [
    // User Management
    {
      resource: 'users',
      action: 'create',
      category: 'user_management',
      description: 'Create new users',
    },
    {
      resource: 'users',
      action: 'read',
      category: 'user_management',
      description: 'View users',
    },
    {
      resource: 'users',
      action: 'update',
      category: 'user_management',
      description: 'Update users',
    },
    {
      resource: 'users',
      action: 'delete',
      category: 'user_management',
      description: 'Delete users',
    },

    // Role Management
    {
      resource: 'roles',
      action: 'create',
      category: 'role_management',
      description: 'Create roles',
    },
    {
      resource: 'roles',
      action: 'read',
      category: 'role_management',
      description: 'View roles',
    },
    {
      resource: 'roles',
      action: 'update',
      category: 'role_management',
      description: 'Update roles',
    },
    {
      resource: 'roles',
      action: 'delete',
      category: 'role_management',
      description: 'Delete roles',
    },
    {
      resource: 'roles',
      action: 'assign_permissions',
      category: 'role_management',
      description: 'Assign permissions to roles',
    },

    // Project Management
    {
      resource: 'projects',
      action: 'create',
      category: 'project_management',
      description: 'Create projects',
    },
    {
      resource: 'projects',
      action: 'read',
      category: 'project_management',
      description: 'View projects',
    },
    {
      resource: 'projects',
      action: 'update',
      category: 'project_management',
      description: 'Update projects',
    },
    {
      resource: 'projects',
      action: 'delete',
      category: 'project_management',
      description: 'Delete projects',
    },
    {
      resource: 'projects',
      action: 'manage',
      category: 'project_management',
      description: 'Full project management access',
    },
    {
      resource: 'projects',
      action: 'assign_resources',
      category: 'project_management',
      description: 'Assign resources to projects',
    },

    // Approvals Management
    {
      resource: 'approvals',
      action: 'read',
      category: 'approvals',
      description: 'View approvals',
    },
    {
      resource: 'approvals',
      action: 'create',
      category: 'approvals',
      description: 'Create approvals',
    },
    {
      resource: 'approvals',
      action: 'update',
      category: 'approvals',
      description: 'Update approvals',
    },
    {
      resource: 'approvals',
      action: 'approve',
      category: 'approvals',
      description: 'Approve items',
    },
    {
      resource: 'approvals',
      action: 'reject',
      category: 'approvals',
      description: 'Reject items',
    },

    // DSD Management (Daily Site Diary)
    {
      resource: 'dsd',
      action: 'create',
      category: 'dsd_management',
      description: 'Create DSDs',
    },
    {
      resource: 'dsd',
      action: 'read',
      category: 'dsd_management',
      description: 'View DSDs',
    },
    {
      resource: 'dsd',
      action: 'update',
      category: 'dsd_management',
      description: 'Update DSDs',
    },
    {
      resource: 'dsd',
      action: 'approve',
      category: 'dsd_management',
      description: 'Approve DSDs',
    },
    {
      resource: 'dsd',
      action: 'reject',
      category: 'dsd_management',
      description: 'Reject DSDs',
    },

    // Employee Management
    {
      resource: 'employees',
      action: 'create',
      category: 'employee_management',
      description: 'Create employees',
    },
    {
      resource: 'employees',
      action: 'read',
      category: 'employee_management',
      description: 'View employees',
    },
    {
      resource: 'employees',
      action: 'update',
      category: 'employee_management',
      description: 'Update employees',
    },
    {
      resource: 'employees',
      action: 'delete',
      category: 'employee_management',
      description: 'Delete employees',
    },

    // Asset Management
    {
      resource: 'assets',
      action: 'create',
      category: 'asset_management',
      description: 'Create assets',
    },
    {
      resource: 'assets',
      action: 'read',
      category: 'asset_management',
      description: 'View assets',
    },
    {
      resource: 'assets',
      action: 'update',
      category: 'asset_management',
      description: 'Update assets',
    },
    {
      resource: 'assets',
      action: 'delete',
      category: 'asset_management',
      description: 'Delete assets',
    },

    // Activity Progress Management
    {
      resource: 'activity_progress',
      action: 'create',
      category: 'progress_tracking',
      description: 'Create activity progress records',
    },
    {
      resource: 'activity_progress',
      action: 'read',
      category: 'progress_tracking',
      description: 'View activity progress',
    },
    {
      resource: 'activity_progress',
      action: 'update',
      category: 'progress_tracking',
      description: 'Update activity progress',
    },
    {
      resource: 'activity_progress',
      action: 'delete',
      category: 'progress_tracking',
      description: 'Delete activity progress',
    },

    // Resource Management
    {
      resource: 'resources',
      action: 'assign_labour',
      category: 'resource_management',
      description: 'Assign labour to activities',
    },
    {
      resource: 'resources',
      action: 'assign_plant',
      category: 'resource_management',
      description: 'Assign plant/equipment',
    },
    {
      resource: 'resources',
      action: 'view',
      category: 'resource_management',
      description: 'View resource allocations',
    },

    // Reporting
    {
      resource: 'reports',
      action: 'read',
      category: 'reporting',
      description: 'View reports',
    },
    {
      resource: 'reports',
      action: 'view_all',
      category: 'reporting',
      description: 'View all reports',
    },
    {
      resource: 'reports',
      action: 'view_own',
      category: 'reporting',
      description: 'View own reports',
    },
    {
      resource: 'reports',
      action: 'export',
      category: 'reporting',
      description: 'Export reports',
    },

    // Analytics
    {
      resource: 'analytics',
      action: 'read',
      category: 'analytics',
      description: 'View analytics',
    },
    {
      resource: 'analytics',
      action: 'create',
      category: 'analytics',
      description: 'Create analytics reports',
    },
    {
      resource: 'analytics',
      action: 'export',
      category: 'analytics',
      description: 'Export analytics',
    },

    // Master Data
    {
      resource: 'master_data',
      action: 'sync',
      category: 'master_data',
      description: 'Sync master data',
    },
    {
      resource: 'master_data',
      action: 'view',
      category: 'master_data',
      description: 'View master data',
    },

    // Settings
    {
      resource: 'settings',
      action: 'manage',
      category: 'settings',
      description: 'Manage system settings',
    },
    {
      resource: 'settings',
      action: 'read',
      category: 'settings',
      description: 'View settings',
    },
  ];

  const createdPermissions = await Promise.all(
    permissions.map((permission) =>
      prisma.permission.upsert({
        where: {
          resource_action: {
            resource: permission.resource,
            action: permission.action,
          },
        },
        update: permission,
        create: permission,
      }),
    ),
  );

  console.log(`✓ Created ${createdPermissions.length} permissions`);
  return createdPermissions;
}

interface RolesResult {
  superAdminRole: Role;
  executiveRole: Role;
  projectManagerRole: Role;
  quantitySurveyorRole: Role;
  siteEngineerRole: Role;
  foremanRole: Role;
  timekeeperRole: Role;
}

async function createRoles(permissions: Permission[]): Promise<RolesResult> {
  console.log('Creating roles...');

  // Create Super Admin role (won't actually use permissions, isSuperAdmin flag handles this)
  const superAdminRole = await prisma.role.upsert({
    where: { slug: 'super_admin' },
    update: {
      name: 'Super Admin',
      description: 'Full system access',
      isSystem: true,
      isActive: true,
    },
    create: {
      name: 'Super Admin',
      slug: 'super_admin',
      description: 'Full system access',
      isSystem: true,
    },
  });

  // Helper to get permission IDs by resource.action format
  const getPermissionIds = (permissionKeys: string[]): string[] => {
    return permissionKeys.map((key) => {
      const [resource, action] = key.split('.');
      const perm = permissions.find(
        (p) => p.resource === resource && p.action === action,
      );
      if (!perm) throw new Error(`Permission not found: ${key}`);
      return perm.id;
    });
  };

  // Executive Role
  const executiveRole = await prisma.role.upsert({
    where: { slug: 'executive' },
    update: {
      name: 'Executive',
      description: 'Executive level access',
      isSystem: false,
      isActive: true,
    },
    create: {
      name: 'Executive',
      slug: 'executive',
      description: 'Executive level access',
      isSystem: false,
    },
  });

  await prisma.rolePermission.createMany({
    data: getPermissionIds([
      'projects.read',
      'approvals.read',
      'dsd.read',
      'reports.read',
      'reports.view_all',
      'reports.export',
      'analytics.read',
      'analytics.export',
    ]).map((permissionId) => ({
      roleId: executiveRole.id,
      permissionId,
    })),
    skipDuplicates: true,
  });

  // Project Manager Role
  const projectManagerRole = await prisma.role.upsert({
    where: { slug: 'project_manager' },
    update: {
      name: 'Project Manager',
      description: 'Manages projects and approves DSDs',
      isSystem: false,
      isActive: true,
    },
    create: {
      name: 'Project Manager',
      slug: 'project_manager',
      description: 'Manages projects and approves DSDs',
      isSystem: false,
    },
  });

  await prisma.rolePermission.createMany({
    data: getPermissionIds([
      'projects.create',
      'projects.read',
      'projects.update',
      'projects.manage',
      'projects.assign_resources',
      'approvals.read',
      'approvals.approve',
      'approvals.reject',
      'dsd.read',
      'dsd.approve',
      'dsd.reject',
      'employees.read',
      'assets.read',
      'activity_progress.read',
      'resources.view',
      'resources.assign_labour',
      'resources.assign_plant',
      'reports.read',
      'reports.view_all',
      'reports.export',
      'analytics.read',
    ]).map((permissionId) => ({
      roleId: projectManagerRole.id,
      permissionId,
    })),
    skipDuplicates: true,
  });

  // Quantity Surveyor Role
  const quantitySurveyorRole = await prisma.role.upsert({
    where: { slug: 'quantity_surveyor' },
    update: {
      name: 'Quantity Surveyor',
      description: 'Manages BOQs and quantities',
      isSystem: false,
      isActive: true,
    },
    create: {
      name: 'Quantity Surveyor',
      slug: 'quantity_surveyor',
      description: 'Manages BOQs and quantities',
      isSystem: false,
    },
  });

  await prisma.rolePermission.createMany({
    data: getPermissionIds([
      'projects.read',
      'projects.update',
      'approvals.read',
      'dsd.read',
      'activity_progress.create',
      'activity_progress.read',
      'activity_progress.update',
      'reports.read',
      'reports.view_all',
      'reports.export',
      'analytics.read',
    ]).map((permissionId) => ({
      roleId: quantitySurveyorRole.id,
      permissionId,
    })),
    skipDuplicates: true,
  });

  // Site Engineer Role
  const siteEngineerRole = await prisma.role.upsert({
    where: { slug: 'site_engineer' },
    update: {
      name: 'Site Engineer',
      description: 'Technical oversight on site',
      isSystem: false,
      isActive: true,
    },
    create: {
      name: 'Site Engineer',
      slug: 'site_engineer',
      description: 'Technical oversight on site',
      isSystem: false,
    },
  });

  await prisma.rolePermission.createMany({
    data: getPermissionIds([
      'projects.read',
      'approvals.read',
      'approvals.create',
      'dsd.create',
      'dsd.read',
      'dsd.update',
      'activity_progress.read',
      'resources.view',
      'reports.read',
      'reports.view_own',
    ]).map((permissionId) => ({
      roleId: siteEngineerRole.id,
      permissionId,
    })),
    skipDuplicates: true,
  });

  // Foreman Role
  const foremanRole = await prisma.role.upsert({
    where: { slug: 'foreman' },
    update: {
      name: 'Foreman',
      description: 'Creates and manages DSDs',
      isSystem: false,
      isActive: true,
    },
    create: {
      name: 'Foreman',
      slug: 'foreman',
      description: 'Creates and manages DSDs',
      isSystem: false,
    },
  });

  await prisma.rolePermission.createMany({
    data: getPermissionIds([
      'projects.read',
      'approvals.read',
      'approvals.create',
      'dsd.create',
      'dsd.read',
      'dsd.update',
      'resources.assign_labour',
      'resources.view',
      'reports.read',
      'reports.view_own',
    ]).map((permissionId) => ({
      roleId: foremanRole.id,
      permissionId,
    })),
    skipDuplicates: true,
  });

  // Timekeeper Role
  const timekeeperRole = await prisma.role.upsert({
    where: { slug: 'timekeeper' },
    update: {
      name: 'Timekeeper',
      description: 'Tracks time and attendance',
      isSystem: false,
      isActive: true,
    },
    create: {
      name: 'Timekeeper',
      slug: 'timekeeper',
      description: 'Tracks time and attendance',
      isSystem: false,
    },
  });

  await prisma.rolePermission.createMany({
    data: getPermissionIds([
      'projects.read',
      'employees.read',
      'resources.view',
      'reports.read',
      'reports.view_own',
    ]).map((permissionId) => ({
      roleId: timekeeperRole.id,
      permissionId,
    })),
    skipDuplicates: true,
  });

  console.log('✓ Created 7 roles with permissions');

  return {
    superAdminRole,
    executiveRole,
    projectManagerRole,
    quantitySurveyorRole,
    siteEngineerRole,
    foremanRole,
    timekeeperRole,
  };
}

async function createSuperAdmin(role: Role): Promise<void> {
  console.log('Creating Super Admin user...');

  const hashedPassword = await hashPassword('Tanseeq@2024');

  await prisma.user.upsert({
    where: { email: 'admin@tanseeq.com' },
    update: {},
    create: {
      email: 'admin@tanseeq.com',
      password: hashedPassword,
      firstName: 'Super',
      lastName: 'Admin',
      roleId: role.id,
      isSuperAdmin: true,
      isActive: true,
      mustChangePassword: true,
    },
  });

  console.log(
    '✓ Created Super Admin (email: admin@tanseeq.com, password: Tanseeq@2024)',
  );
}

async function createMockEmployees(roles: RolesResult) {
  console.log('Creating 20 mock employees...');

  const hashedPassword = await hashPassword('Tanseeq@2024');

  const mockEmployees: Array<{
    firstName: string;
    lastName: string;
    email: string;
    role: Role;
    employeeId: string;
  }> = [
    {
      firstName: 'Ahmed',
      lastName: 'Al-Farsi',
      email: 'ahmed.alfarsi@tanseeq.com',
      role: roles.executiveRole,
      employeeId: 'EMP001',
    },
    {
      firstName: 'Fatima',
      lastName: 'Al-Harthy',
      email: 'fatima.alharthy@tanseeq.com',
      role: roles.projectManagerRole,
      employeeId: 'EMP002',
    },
    {
      firstName: 'Mohammed',
      lastName: 'Al-Balushi',
      email: 'mohammed.albalushi@tanseeq.com',
      role: roles.projectManagerRole,
      employeeId: 'EMP003',
    },
    {
      firstName: 'Aisha',
      lastName: 'Al-Rashdi',
      email: 'aisha.alrashdi@tanseeq.com',
      role: roles.quantitySurveyorRole,
      employeeId: 'EMP004',
    },
    {
      firstName: 'Omar',
      lastName: 'Al-Habsi',
      email: 'omar.alhabsi@tanseeq.com',
      role: roles.quantitySurveyorRole,
      employeeId: 'EMP005',
    },
    {
      firstName: 'Salim',
      lastName: 'Al-Zadjali',
      email: 'salim.alzadjali@tanseeq.com',
      role: roles.siteEngineerRole,
      employeeId: 'EMP006',
    },
    {
      firstName: 'Maryam',
      lastName: 'Al-Hinai',
      email: 'maryam.alhinai@tanseeq.com',
      role: roles.siteEngineerRole,
      employeeId: 'EMP007',
    },
    {
      firstName: 'Khalid',
      lastName: 'Al-Qasmi',
      email: 'khalid.alqasmi@tanseeq.com',
      role: roles.siteEngineerRole,
      employeeId: 'EMP008',
    },
    {
      firstName: 'Noura',
      lastName: 'Al-Busaidi',
      email: 'noura.albusaidi@tanseeq.com',
      role: roles.foremanRole,
      employeeId: 'EMP009',
    },
    {
      firstName: 'Rashid',
      lastName: 'Al-Lawati',
      email: 'rashid.allawati@tanseeq.com',
      role: roles.foremanRole,
      employeeId: 'EMP010',
    },
    {
      firstName: 'Huda',
      lastName: 'Al-Siyabi',
      email: 'huda.alsiyabi@tanseeq.com',
      role: roles.foremanRole,
      employeeId: 'EMP011',
    },
    {
      firstName: 'Ibrahim',
      lastName: 'Al-Wahaibi',
      email: 'ibrahim.alwahaibi@tanseeq.com',
      role: roles.foremanRole,
      employeeId: 'EMP012',
    },
    {
      firstName: 'Layla',
      lastName: 'Al-Mughairi',
      email: 'layla.almughairi@tanseeq.com',
      role: roles.foremanRole,
      employeeId: 'EMP013',
    },
    {
      firstName: 'Saeed',
      lastName: 'Al-Shanfari',
      email: 'saeed.alshanfari@tanseeq.com',
      role: roles.foremanRole,
      employeeId: 'EMP014',
    },
    {
      firstName: 'Amina',
      lastName: 'Al-Maskari',
      email: 'amina.almaskari@tanseeq.com',
      role: roles.timekeeperRole,
      employeeId: 'EMP015',
    },
    {
      firstName: 'Yousef',
      lastName: 'Al-Dhahli',
      email: 'yousef.aldhahli@tanseeq.com',
      role: roles.timekeeperRole,
      employeeId: 'EMP016',
    },
    {
      firstName: 'Zainab',
      lastName: 'Al-Kindi',
      email: 'zainab.alkindi@tanseeq.com',
      role: roles.timekeeperRole,
      employeeId: 'EMP017',
    },
    {
      firstName: 'Hassan',
      lastName: 'Al-Rawahi',
      email: 'hassan.alrawahi@tanseeq.com',
      role: roles.projectManagerRole,
      employeeId: 'EMP018',
    },
    {
      firstName: 'Mariam',
      lastName: 'Al-Hajri',
      email: 'mariam.alhajri@tanseeq.com',
      role: roles.quantitySurveyorRole,
      employeeId: 'EMP019',
    },
    {
      firstName: 'Abdullah',
      lastName: 'Al-Ghassani',
      email: 'abdullah.alghassani@tanseeq.com',
      role: roles.siteEngineerRole,
      employeeId: 'EMP020',
    },
  ];

  const createdEmployees = await Promise.all(
    mockEmployees.map((employee) =>
      prisma.user.upsert({
        where: { email: employee.email },
        update: {},
        create: {
          email: employee.email,
          password: hashedPassword,
          firstName: employee.firstName,
          lastName: employee.lastName,
          roleId: employee.role.id,
          employeeId: employee.employeeId,
          isActive: true,
          mustChangePassword: true,
        },
      }),
    ),
  );

  console.log(`✓ Created ${createdEmployees.length} mock employees`);
  console.log('  - 1 Executive');
  console.log('  - 3 Project Managers');
  console.log('  - 3 Quantity Surveyors');
  console.log('  - 4 Site Engineers');
  console.log('  - 6 Foremen');
  console.log('  - 3 Timekeepers');
  console.log('  - Default password for all: Tanseeq@2024');

  return createdEmployees;
}

async function createEmployeesTable() {
  console.log('Creating employees table records...');

  const mockEmployees = [
    {
      employeeId: 'D365-EMP001',
      firstName: 'Ahmed',
      lastName: 'Al-Farsi',
    },
    {
      employeeId: 'D365-EMP002',
      firstName: 'Sara',
      lastName: 'Al-Hinai',
    },
    {
      employeeId: 'D365-EMP003',
      firstName: 'Khalid',
      lastName: 'Al-Maamari',
    },
    {
      employeeId: 'D365-EMP004',
      firstName: 'Fatima',
      lastName: 'Al-Suleimani',
    },
    {
      employeeId: 'D365-EMP005',
      firstName: 'Mohammed',
      lastName: 'Al-Busaidi',
    },
  ];

  const createdEmployees = await Promise.all(
    mockEmployees.map((employee) =>
      prisma.employee.upsert({
        where: { employeeId: employee.employeeId },
        update: {},
        create: {
          employeeId: employee.employeeId,
          firstName: employee.firstName,
          lastName: employee.lastName,
        },
      }),
    ),
  );

  console.log(
    `✓ Created ${createdEmployees.length} employees in employees table`,
  );
  return createdEmployees;
}

async function createAssetsTable() {
  console.log('Creating assets table records...');

  const mockAssets = [
    {
      assetId: 'D365-AST001',
      assetCode: 'CRANE-001',
      assetName: 'Tower Crane - Liebherr 630 EC-H',
    },
    {
      assetId: 'D365-AST002',
      assetCode: 'EXCAVATOR-001',
      assetName: 'Hydraulic Excavator - Caterpillar 320',
    },
    {
      assetId: 'D365-AST003',
      assetCode: 'LOADER-001',
      assetName: 'Wheel Loader - Volvo L120H',
    },
    {
      assetId: 'D365-AST004',
      assetCode: 'MIXER-001',
      assetName: 'Concrete Mixer Truck - Mercedes-Benz',
    },
    {
      assetId: 'D365-AST005',
      assetCode: 'GENERATOR-001',
      assetName: 'Diesel Generator - Cummins 500 KVA',
    },
  ];

  const createdAssets = await Promise.all(
    mockAssets.map((asset) =>
      prisma.asset.upsert({
        where: { assetId: asset.assetId },
        update: {},
        create: {
          assetId: asset.assetId,
          assetCode: asset.assetCode,
          assetName: asset.assetName,
        },
      }),
    ),
  );

  console.log(`✓ Created ${createdAssets.length} assets in assets table`);
  return createdAssets;
}

async function createDSDRecords() {
  console.log('Creating DSD records...');

  // First, delete existing DSDs

  // Get project by D365 ID
  const project = await prisma.project.findFirst({
    where: { d365ProjectId: 'PSE20251017' },
  });

  if (!project) {
    console.log('  ⚠️  Project PSE20251017 not found, skipping DSD creation');
    return [];
  }

  // Get activities (subactivities) for this project
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const activityClient = prisma['activity' as keyof typeof prisma] as any;
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment
  const activities = await activityClient.findMany({
    where: {
      projectId: project.id,
      outlineLevel: { gt: 1 }, // Only subactivities
    },
    take: 10, // Get first 10 activities
  });

  // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
  if (activities.length === 0) {
    console.log(
      '  ⚠️  No activities found for project PSE20251017, skipping DSD creation',
    );
    return [];
  }

  // Get employees from employee table
  const employees = await prisma.employee.findMany({ take: 5 });
  if (employees.length === 0) {
    console.log('  ⚠️  No employees found, skipping DSD creation');
    return [];
  }

  // Get assets from asset table
  const assets = await prisma.asset.findMany({ take: 5 });
  if (assets.length === 0) {
    console.log('  ⚠️  No assets found, skipping DSD creation');
    return [];
  }

  // Get a user for submittedById and approvedById
  const pmUser = await prisma.user.findFirst({
    where: { email: { contains: 'manager' } },
  });
  const foremanUser = await prisma.user.findFirst({
    where: { email: { contains: 'foreman' } },
  });

  const submitterId = foremanUser?.id || pmUser?.id;
  const approverId = pmUser?.id;

  // DSD templates with different statuses
  const dsdTemplates = [
    {
      status: 'IN_PROGRESS',
      startTime: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
      endTime: null,
      completedQuantity: null,
      photobeforeUrl: 'https://storage.tanseeq.com/dsds/before-001.jpg',
      photoafterUrl: null,
      submittedById: null,
      submittedAt: null,
      approvedById: null,
      approvedAt: null,
      approverNotes: null,
      employeeCount: 3,
      assetCount: 2,
      employeeHours: null as number[] | null,
      assetHours: null as number[] | null,
    },
    {
      status: 'IN_PROGRESS',
      startTime: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
      endTime: null,
      completedQuantity: null,
      photobeforeUrl: 'https://storage.tanseeq.com/dsds/before-002.jpg',
      photoafterUrl: null,
      submittedById: null,
      submittedAt: null,
      approvedById: null,
      approvedAt: null,
      approverNotes: null,
      employeeCount: 4,
      assetCount: 3,
      employeeHours: null as number[] | null,
      assetHours: null as number[] | null,
    },
    {
      status: 'COMPLETED',
      startTime: new Date(Date.now() - 24 * 60 * 60 * 1000), // Yesterday
      endTime: new Date(Date.now() - 16 * 60 * 60 * 1000), // Yesterday + 8h
      completedQuantity: 150.5,
      photobeforeUrl: 'https://storage.tanseeq.com/dsds/before-003.jpg',
      photoafterUrl: 'https://storage.tanseeq.com/dsds/after-003.jpg',
      submittedById: null,
      submittedAt: null,
      approvedById: null,
      approvedAt: null,
      approverNotes: null,
      employeeCount: 3,
      assetCount: 2,
      employeeHours: [8.0, 8.0, 7.5],
      assetHours: [6.0, 5.5],
    },
    {
      status: 'COMPLETED',
      startTime: new Date(Date.now() - 48 * 60 * 60 * 1000), // 2 days ago
      endTime: new Date(Date.now() - 40 * 60 * 60 * 1000), // 2 days ago + 8h
      completedQuantity: 200.0,
      photobeforeUrl: 'https://storage.tanseeq.com/dsds/before-004.jpg',
      photoafterUrl: 'https://storage.tanseeq.com/dsds/after-004.jpg',
      submittedById: null,
      submittedAt: null,
      approvedById: null,
      approvedAt: null,
      approverNotes: null,
      employeeCount: 5,
      assetCount: 3,
      employeeHours: [8.0, 8.0, 8.0, 7.0, 6.5],
      assetHours: [8.0, 7.5, 6.0],
    },
    {
      status: 'COMPLETED',
      startTime: new Date(Date.now() - 72 * 60 * 60 * 1000), // 3 days ago
      endTime: new Date(Date.now() - 64 * 60 * 60 * 1000), // 3 days ago + 8h
      completedQuantity: 175.25,
      photobeforeUrl: 'https://storage.tanseeq.com/dsds/before-005.jpg',
      photoafterUrl: 'https://storage.tanseeq.com/dsds/after-005.jpg',
      submittedById: submitterId,
      submittedAt: new Date(Date.now() - 64 * 60 * 60 * 1000),
      approvedById: null,
      approvedAt: null,
      approverNotes: null,
      employeeCount: 4,
      assetCount: 2,
      employeeHours: [8.0, 8.0, 7.5, 8.0],
      assetHours: [7.0, 6.5],
    },
    {
      status: 'COMPLETED',
      startTime: new Date(Date.now() - 96 * 60 * 60 * 1000), // 4 days ago
      endTime: new Date(Date.now() - 88 * 60 * 60 * 1000), // 4 days ago + 8h
      completedQuantity: 225.0,
      photobeforeUrl: 'https://storage.tanseeq.com/dsds/before-006.jpg',
      photoafterUrl: 'https://storage.tanseeq.com/dsds/after-006.jpg',
      submittedById: submitterId,
      submittedAt: new Date(Date.now() - 88 * 60 * 60 * 1000),
      approvedById: null,
      approvedAt: null,
      approverNotes: null,
      employeeCount: 3,
      assetCount: 2,
      employeeHours: [8.0, 8.0, 8.0],
      assetHours: [8.0, 7.0],
    },
    {
      status: 'APPROVED',
      startTime: new Date(Date.now() - 120 * 60 * 60 * 1000), // 5 days ago
      endTime: new Date(Date.now() - 112 * 60 * 60 * 1000), // 5 days ago + 8h
      completedQuantity: 300.0,
      photobeforeUrl: 'https://storage.tanseeq.com/dsds/before-007.jpg',
      photoafterUrl: 'https://storage.tanseeq.com/dsds/after-007.jpg',
      submittedById: submitterId,
      submittedAt: new Date(Date.now() - 112 * 60 * 60 * 1000),
      approvedById: approverId,
      approvedAt: new Date(Date.now() - 110 * 60 * 60 * 1000),
      approverNotes: 'Excellent work, approved!',
      employeeCount: 5,
      assetCount: 3,
      employeeHours: [8.0, 8.0, 8.0, 8.0, 8.0],
      assetHours: [8.0, 8.0, 7.5],
    },
    {
      status: 'APPROVED',
      startTime: new Date(Date.now() - 144 * 60 * 60 * 1000), // 6 days ago
      endTime: new Date(Date.now() - 136 * 60 * 60 * 1000), // 6 days ago + 8h
      completedQuantity: 250.75,
      photobeforeUrl: 'https://storage.tanseeq.com/dsds/before-008.jpg',
      photoafterUrl: 'https://storage.tanseeq.com/dsds/after-008.jpg',
      submittedById: submitterId,
      submittedAt: new Date(Date.now() - 136 * 60 * 60 * 1000),
      approvedById: approverId,
      approvedAt: new Date(Date.now() - 134 * 60 * 60 * 1000),
      approverNotes: 'Good quality work, well done.',
      employeeCount: 4,
      assetCount: 2,
      employeeHours: [8.0, 8.0, 7.5, 8.0],
      assetHours: [7.0, 7.5],
    },
  ];

  const createdDSDs: Array<{
    dsd: any;
    employeeCount: number;
    assetCount: number;
  }> = [];

  // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument
  for (let i = 0; i < Math.min(dsdTemplates.length, activities.length); i++) {
    const template = dsdTemplates[i];
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment
    const activity = activities[i];

    // Create DSD
    const dsd = await prisma.dsd.create({
      data: {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
        activityId: activity.id,
        startTime: template.startTime,
        endTime: template.endTime,
        dsdStatus: template.status,
        completedQuantity: template.completedQuantity,
        photobeforeUrl: template.photobeforeUrl,
        photoafterUrl: template.photoafterUrl,
        submittedById: template.submittedById,
        submittedAt: template.submittedAt,
        approvedById: template.approvedById,
        approvedAt: template.approvedAt,
        approverNotes: template.approverNotes,
      },
    });

    // Create employee timesheets
    const employeeTimesheets: Array<any> = [];
    for (let j = 0; j < template.employeeCount && j < employees.length; j++) {
      const employee = employees[j];
      const hoursWorked = template.employeeHours?.[j] || null;

      const timesheet = await prisma.dsdEmployeeTimesheet.create({
        data: {
          dsdId: dsd.id,
          employeeId: employee.employeeId,
          hoursWorked,
        },
      });
      employeeTimesheets.push(timesheet);
    }

    // Create asset timesheets
    const assetTimesheets: Array<any> = [];
    for (let k = 0; k < template.assetCount && k < assets.length; k++) {
      const asset = assets[k];
      const hoursUsed = template.assetHours?.[k] || null;

      const timesheet = await prisma.dsdAssetsTimesheet.create({
        data: {
          dsdId: dsd.id,
          assetId: asset.assetId,
          hoursUsed,
        },
      });
      assetTimesheets.push(timesheet);
    }

    createdDSDs.push({
      dsd,
      employeeCount: employeeTimesheets.length,
      assetCount: assetTimesheets.length,
    });
  }

  console.log(`✓ Created ${createdDSDs.length} DSD records`);
  console.log(`  - 2 IN_PROGRESS`);
  console.log(`  - 4 COMPLETED`);
  console.log(`  - 2 APPROVED`);
  console.log(`  - Each DSD has employees and assets assigned`);

  return createdDSDs;
}

async function main() {
  console.log('🌱 Starting database seed...\n');

  try {
    const permissions = await createPermissions();
    const roles = await createRoles(permissions);
    await createSuperAdmin(roles.superAdminRole);
    const employees = await createMockEmployees(roles);
    const employeesTable = await createEmployeesTable();
    const assetsTable = await createAssetsTable();
    const dsds = await createDSDRecords();

    console.log('\n✅ Database seeded successfully!');
    console.log('\n📋 Summary:');
    console.log(`   - ${permissions.length} permissions created`);
    console.log('   - 7 roles created');
    console.log('   - 1 super admin created');
    console.log(`   - ${employees.length} mock employees created`);
    console.log(
      `   - ${employeesTable.length} employees table records created`,
    );
    console.log(`   - ${assetsTable.length} assets table records created`);
    console.log(`   - ${dsds.length} DSD records created`);
    console.log('\n🔑 Login credentials:');
    console.log('   Email: admin@tanseeq.com');
    console.log('   Password: Tanseeq@2024');
    console.log('\n⚠️  All users must change their password on first login\n');
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
