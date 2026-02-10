import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { RolesService } from './roles.service';
import { CreateRoleDto, UpdateRoleDto, AssignPermissionsDto } from './dto';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { User } from '@prisma/client';

@ApiTags('Roles')
@ApiBearerAuth()
@Controller('roles')
@UseGuards(PermissionsGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  @RequirePermissions({ resource: 'roles', action: 'create' })
  @ApiOperation({ summary: 'Create a new role (Super Admin only)' })
  @ApiCreatedResponse({ description: 'Role created successfully' })
  async create(
    @Body() createRoleDto: CreateRoleDto,
    @CurrentUser() currentUser: User,
  ) {
    return this.rolesService.create(createRoleDto, currentUser.id);
  }

  @Get()
  @RequirePermissions({ resource: 'roles', action: 'read' })
  @ApiOperation({ summary: 'Get all roles' })
  @ApiOkResponse({ description: 'List of roles' })
  async findAll() {
    return this.rolesService.findAll();
  }

  @Get(':id')
  @RequirePermissions({ resource: 'roles', action: 'read' })
  @ApiOperation({ summary: 'Get a role by ID with permissions' })
  @ApiOkResponse({ description: 'Role found' })
  @ApiNotFoundResponse({ description: 'Role not found' })
  async findOne(@Param('id') id: string) {
    return this.rolesService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions({ resource: 'roles', action: 'update' })
  @ApiOperation({ summary: 'Update a role (Super Admin only)' })
  @ApiOkResponse({ description: 'Role updated successfully' })
  @ApiNotFoundResponse({ description: 'Role not found' })
  async update(
    @Param('id') id: string,
    @Body() updateRoleDto: UpdateRoleDto,
    @CurrentUser() currentUser: User,
  ) {
    return this.rolesService.update(id, updateRoleDto, currentUser.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions({ resource: 'roles', action: 'delete' })
  @ApiOperation({
    summary: 'Delete a role (Super Admin only, non-system roles only)',
  })
  @ApiNoContentResponse({ description: 'Role deleted successfully' })
  @ApiNotFoundResponse({ description: 'Role not found' })
  async remove(@Param('id') id: string, @CurrentUser() currentUser: User) {
    await this.rolesService.remove(id, currentUser.id);
  }

  @Post(':id/permissions')
  @RequirePermissions({ resource: 'roles', action: 'assign_permissions' })
  @ApiOperation({ summary: 'Assign permissions to a role' })
  @ApiOkResponse({ description: 'Permissions assigned successfully' })
  async assignPermissions(
    @Param('id') id: string,
    @Body() assignPermissionsDto: AssignPermissionsDto,
    @CurrentUser() currentUser: User,
  ) {
    return this.rolesService.assignPermissions(
      id,
      assignPermissionsDto,
      currentUser.id,
    );
  }

  @Delete(':roleId/permissions/:permissionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions({ resource: 'roles', action: 'assign_permissions' })
  @ApiOperation({ summary: 'Remove a permission from a role' })
  @ApiNoContentResponse({ description: 'Permission removed successfully' })
  async removePermission(
    @Param('roleId') roleId: string,
    @Param('permissionId') permissionId: string,
    @CurrentUser() currentUser: User,
  ) {
    await this.rolesService.removePermission(
      roleId,
      permissionId,
      currentUser.id,
    );
  }
}
