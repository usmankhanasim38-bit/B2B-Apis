import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma';
import { AuditService } from '../audit/audit.service';
import { CreateRoleDto, UpdateRoleDto, AssignPermissionsDto } from './dto';

@Injectable()
export class RolesService {
  private readonly logger = new Logger(RolesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async create(createRoleDto: CreateRoleDto, createdById?: string) {
    const { name, slug } = createRoleDto;

    // Check if role with same name or slug exists
    const existing = await this.prisma.role.findFirst({
      where: {
        OR: [{ name }, { slug }],
      },
    });

    if (existing) {
      throw new ConflictException('Role with this name or slug already exists');
    }

    const role = await this.prisma.role.create({
      data: createRoleDto,
    });

    await this.auditService.log({
      userId: createdById,
      action: 'role.create',
      resource: 'Role',
      resourceId: role.id,
      metadata: { name: role.name },
    });

    this.logger.log(`Role created: ${role.name}`);
    return role;
  }

  async findAll() {
    return this.prisma.role.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });
  }

  async findOne(id: string) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    return role;
  }

  async update(id: string, updateRoleDto: UpdateRoleDto, updatedById?: string) {
    const existingRole = await this.prisma.role.findUnique({
      where: { id },
    });

    if (!existingRole) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    if (existingRole.isSystem) {
      throw new BadRequestException('Cannot modify system roles');
    }

    // Check for conflicts if name or slug is being updated
    if (updateRoleDto.name || updateRoleDto.slug) {
      const conflict = await this.prisma.role.findFirst({
        where: {
          AND: [
            { id: { not: id } },
            {
              OR: [{ name: updateRoleDto.name }, { slug: updateRoleDto.slug }],
            },
          ],
        },
      });

      if (conflict) {
        throw new ConflictException(
          'Role with this name or slug already exists',
        );
      }
    }

    const role = await this.prisma.role.update({
      where: { id },
      data: updateRoleDto,
    });

    await this.auditService.log({
      userId: updatedById,
      action: 'role.update',
      resource: 'Role',
      resourceId: id,
      metadata: { changes: updateRoleDto },
    });

    this.logger.log(`Role updated: ${role.name}`);
    return role;
  }

  async remove(id: string, deletedById?: string) {
    const role = await this.prisma.role.findUnique({
      where: { id },
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    if (role.isSystem) {
      throw new BadRequestException('Cannot delete system roles');
    }

    // Check if any users have this role
    const usersWithRole = await this.prisma.user.count({
      where: { roleId: id },
    });

    if (usersWithRole > 0) {
      throw new BadRequestException(
        `Cannot delete role. ${usersWithRole} user(s) are assigned to this role`,
      );
    }

    await this.prisma.role.delete({
      where: { id },
    });

    await this.auditService.log({
      userId: deletedById,
      action: 'role.delete',
      resource: 'Role',
      resourceId: id,
      metadata: { name: role.name },
    });

    this.logger.log(`Role deleted: ${role.name}`);
  }

  async assignPermissions(
    id: string,
    assignPermissionsDto: AssignPermissionsDto,
    assignedById?: string,
  ) {
    const role = await this.prisma.role.findUnique({
      where: { id },
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    // Verify all permissions exist
    const permissions = await this.prisma.permission.findMany({
      where: {
        id: { in: assignPermissionsDto.permissionIds },
      },
    });

    if (permissions.length !== assignPermissionsDto.permissionIds.length) {
      throw new BadRequestException('One or more permissions not found');
    }

    // Remove existing permissions
    await this.prisma.rolePermission.deleteMany({
      where: { roleId: id },
    });

    // Assign new permissions
    await this.prisma.rolePermission.createMany({
      data: assignPermissionsDto.permissionIds.map((permissionId) => ({
        roleId: id,
        permissionId,
      })),
    });

    await this.auditService.log({
      userId: assignedById,
      action: 'role.assign_permissions',
      resource: 'Role',
      resourceId: id,
      metadata: {
        permissionCount: assignPermissionsDto.permissionIds.length,
      },
    });

    this.logger.log(`Permissions assigned to role: ${role.name}`);

    return this.findOne(id);
  }

  async removePermission(
    roleId: string,
    permissionId: string,
    removedById?: string,
  ) {
    await this.prisma.rolePermission.deleteMany({
      where: {
        roleId,
        permissionId,
      },
    });

    await this.auditService.log({
      userId: removedById,
      action: 'role.remove_permission',
      resource: 'Role',
      resourceId: roleId,
      metadata: { permissionId },
    });

    this.logger.log(`Permission removed from role: ${roleId}`);
  }
}
