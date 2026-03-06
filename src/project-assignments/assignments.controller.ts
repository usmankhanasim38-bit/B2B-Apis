import {
  Controller,
  Post,
  Delete,
  Get,
  Param,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { AssignmentsService } from './assignments.service';
import {
  AssignUsersToProjectDto,
  ProjectAssignmentResponseDto,
  AssignedUsersGroupedDto,
  MyProjectsResponseDto,
} from './dto';
import { RequirePermissions, CurrentUser } from '../auth/decorators';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import type { User } from '@prisma/client';

@ApiTags('Project Assignments')
@Controller('projects')
@ApiBearerAuth()
@UseGuards(PermissionsGuard)
export class AssignmentsController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  @Post(':projectId/assign-users')
  @RequirePermissions({ resource: 'projects', action: 'assign_resources' })
  @ApiOperation({
    summary: 'Assign users to a project',
    description:
      'Assign one or more users to a project. Each user will be assigned with their existing role from the User table (foreman, quantity_surveyor, or project_manager). Only super admin or users with assign_resources permission can perform this action.',
  })
  @ApiParam({
    name: 'projectId',
    description: 'Project ID',
    example: 'proj-123',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Users assigned successfully',
    type: [ProjectAssignmentResponseDto],
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Project or users not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description:
      'Users with invalid roles (e.g., super_admin) cannot be assigned',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'User already assigned to project',
  })
  async assignUsersToProject(
    @Param('projectId') projectId: string,
    @Body() dto: AssignUsersToProjectDto,
  ): Promise<ProjectAssignmentResponseDto[]> {
    return this.assignmentsService.assignUsersToProject(projectId, dto);
  }

  @Delete(':projectId/delete-user/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions({ resource: 'projects', action: 'assign_resources' })
  @ApiOperation({
    summary: 'Unassign a user from a project',
    description:
      'Remove a user assignment from a project. Only super admin or users with assign_resources permission can perform this action.',
  })
  @ApiParam({
    name: 'projectId',
    description: 'Project ID',
    example: 'proj-123',
  })
  @ApiParam({
    name: 'userId',
    description: 'User ID',
    example: 'user-123',
  })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'User unassigned successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Assignment not found',
  })
  async unassignUserFromProject(
    @Param('projectId') projectId: string,
    @Param('userId') userId: string,
  ): Promise<void> {
    return this.assignmentsService.unassignUserFromProject(projectId, userId);
  }

  @Get(':projectId/get-assigned-users')
  @RequirePermissions({ resource: 'projects', action: 'read' })
  @ApiOperation({
    summary: 'Get assigned users for a project',
    description:
      'Retrieve all users assigned to a project, grouped by role (project_manager, foreman, quantity_surveyor).',
  })
  @ApiParam({
    name: 'projectId',
    description: 'Project ID',
    example: 'proj-123',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Assigned users retrieved successfully',
    type: AssignedUsersGroupedDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Project not found',
  })
  async getAssignedUsers(
    @Param('projectId') projectId: string,
  ): Promise<AssignedUsersGroupedDto> {
    return this.assignmentsService.getAssignedUsers(projectId);
  }

  @Get('my-projects')
  @RequirePermissions({ resource: 'projects', action: 'read' })
  @ApiOperation({
    summary: 'Get projects assigned to current user',
    description:
      'Retrieve all projects assigned to the currently logged-in user. Returns all projects where the user has been assigned a role (project_manager, foreman, or quantity_surveyor). Primarily used by mobile foreman and QS.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Assigned projects retrieved successfully',
    type: [MyProjectsResponseDto],
  })
  async getMyAssignedProjects(
    @CurrentUser() currentUser: User,
  ): Promise<MyProjectsResponseDto[]> {
    return this.assignmentsService.getMyAssignedProjects(currentUser);
  }
}
