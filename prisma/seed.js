"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const adapter_pg_1 = require("@prisma/adapter-pg");
const pg_1 = require("pg");
const bcrypt = __importStar(require("bcrypt"));
const dotenv = __importStar(require("dotenv"));
const envFile = `${process.env.NODE_ENV || 'development'}.env`;
dotenv.config({ path: envFile, override: false });
function getConnectionString() {
    if (process.env.DATABASE_URL)
        return process.env.DATABASE_URL;
    const host = process.env.DATABASE_HOST;
    const port = process.env.DATABASE_PORT || '5432';
    const user = process.env.DATABASE_USERNAME;
    const password = process.env.DATABASE_PASSWORD;
    const db = process.env.DATABASE_NAME;
    if (host && user && password && db) {
        return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/${db}?schema=public`;
    }
    throw new Error('Missing database config: set DATABASE_URL or DATABASE_HOST, DATABASE_USERNAME, DATABASE_PASSWORD, DATABASE_NAME');
}
const connectionString = getConnectionString();
const host = process.env.DATABASE_HOST ?? '';
const isLocalHost = !host ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('127.');
const useSsl = process.env.NODE_ENV === 'staging' ||
    process.env.NODE_ENV === 'production' ||
    (host && !isLocalHost);
const pool = new pg_1.Pool({
    connectionString,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
});
const adapter = new adapter_pg_1.PrismaPg(pool);
const prisma = new client_1.PrismaClient({ adapter });
async function logConnectionInfo() {
    const user = process.env.DATABASE_USERNAME ?? '(from URL)';
    const db = process.env.DATABASE_NAME ?? '(from URL)';
    console.log(`Connecting as user: ${user}, database: ${db}`);
    try {
        const r = await pool.query('SELECT current_user AS u, current_database() AS d');
        const row = r.rows[0];
        if (row)
            console.log(`PostgreSQL current_user: ${row.u}, current_database: ${row.d}`);
    }
    catch (e) {
        console.warn('Could not run connection check query:', e.message);
    }
}
const SALT_ROUNDS = 12;
async function hashPassword(password) {
    return bcrypt.hash(password, SALT_ROUNDS);
}
async function createPermissions() {
    console.log('Creating permissions...');
    const permissions = [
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
    const createdPermissions = await Promise.all(permissions.map((permission) => prisma.permission.upsert({
        where: {
            resource_action: {
                resource: permission.resource,
                action: permission.action,
            },
        },
        update: permission,
        create: permission,
    })));
    console.log(`\u2713 Created ${createdPermissions.length} permissions`);
    return createdPermissions;
}
async function createRoles(permissions) {
    console.log('Creating roles...');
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
    const getPermissionIds = (permissionKeys) => {
        return permissionKeys.map((key) => {
            const [resource, action] = key.split('.');
            const perm = permissions.find((p) => p.resource === resource && p.action === action);
            if (!perm)
                throw new Error(`Permission not found: ${key}`);
            return perm.id;
        });
    };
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
    console.log('\u2713 Created 7 roles with permissions');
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
async function createSuperAdmin(role) {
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
    console.log('\u2713 Created Super Admin (email: admin@tanseeq.com, password: Tanseeq@2024)');
}
async function createMockEmployees(roles) {
    console.log('Creating 20 mock employees...');
    const hashedPassword = await hashPassword('Tanseeq@2024');
    const mockEmployees = [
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
    const createdEmployees = await Promise.all(mockEmployees.map((employee) => prisma.user.upsert({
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
    })));
    console.log(`\u2713 Created ${createdEmployees.length} mock employees`);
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
    const createdEmployees = await Promise.all(mockEmployees.map((employee) => prisma.employee.upsert({
        where: { employeeId: employee.employeeId },
        update: {},
        create: {
            employeeId: employee.employeeId,
            firstName: employee.firstName,
            lastName: employee.lastName,
        },
    })));
    console.log(`\u2713 Created ${createdEmployees.length} employees in employees table`);
    return createdEmployees;
}
async function main() {
    console.log('\uD83C\uDF31 Starting database seed...\n');
    await logConnectionInfo();
    try {
        const permissions = await createPermissions();
        const roles = await createRoles(permissions);
        await createSuperAdmin(roles.superAdminRole);
        const employees = await createMockEmployees(roles);
        const employeesTable = await createEmployeesTable();
        console.log('\n\u2705 Database seeded successfully!');
        console.log('\n\uD83D\uDCCB Summary:');
        console.log(`   - ${permissions.length} permissions created`);
        console.log('   - 7 roles created');
        console.log('   - 1 super admin created');
        console.log(`   - ${employees.length} mock employees created`);
        console.log(`   - ${employeesTable.length} employees table records created`);
        console.log('\n\uD83D\uDD11 Login credentials:');
        console.log('   Email: admin@tanseeq.com');
        console.log('   Password: Tanseeq@2024');
        console.log('\n\u26A0\uFE0F  All users must change their password on first login\n');
    }
    catch (error) {
        console.error('\u274C Error seeding database:', error);
        if (error &&
            typeof error === 'object' &&
            'code' in error &&
            error.code === 'P1010') {
            console.error('\n\uD83D\uDCA1 P1010 = DatabaseAccessDenied. Ensure the ECS task secret (tanseeq-rds-master-password-uat) uses the RDS *master* user (e.g. tanseeq_admin) with full rights on DB "tanseeq". If using a restricted user, grant: GRANT ALL ON ALL TABLES IN SCHEMA public TO <user>; GRANT USAGE, CREATE ON SCHEMA public TO <user>;');
        }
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
