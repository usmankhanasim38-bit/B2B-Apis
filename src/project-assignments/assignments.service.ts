import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma';
import {
  AssignUsersToProjectDto,
  ProjectAssignmentResponseDto,
  AssignedUsersGroupedDto,
  MyProjectsResponseDto,
} from './dto';
import { User } from '@prisma/client';

/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */

@Injectable()
export class AssignmentsService {
  private readonly logger = new Logger(AssignmentsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Assign users to a project
   */
  async assignUsersToProject(
    projectId: string,
    dto: AssignUsersToProjectDto,
  ): Promise<ProjectAssignmentResponseDto[]> {
    this.logger.log(
      `Assigning ${dto.userIds.length} users to project ${projectId}`,
    );

    // Validate project exists
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException(`Project with ID ${projectId} not found`);
    }

    // Validate all users exist and have appropriate roles
    const users = await this.prisma.user.findMany({
      where: { id: { in: dto.userIds } },
      include: { role: true },
    });

    if (users.length !== dto.userIds.length) {
      const foundIds = users.map((u) => u.id);
      const missingIds = dto.userIds.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(`Users not found: ${missingIds.join(', ')}`);
    }

    // Validate users have valid project roles (query from DB, not hardcoded)
    const validProjectRoles = await this.prisma.role.findMany({
      where: {
        slug: {
          in: ['foreman', 'quantity_surveyor', 'project_manager'],
        },
        isActive: true,
      },
      select: {
        slug: true,
      },
    });

    const validRoleSlugs = validProjectRoles.map((r) => r.slug);
    const invalidUsers = users.filter(
      (u) => !validRoleSlugs.includes(u.role.slug),
    );

    if (invalidUsers.length > 0) {
      const invalidUserInfo = invalidUsers.map(
        (u) => `${u.email} (${u.role.slug})`,
      );
      throw new BadRequestException(
        `Users with invalid roles cannot be assigned to projects: ${invalidUserInfo.join(', ')}. Valid roles: ${validRoleSlugs.join(', ')}`,
      );
    }

    // Check for existing assignments
    const existingAssignments = await this.prisma.projectAssignment.findMany({
      where: {
        projectId,
        userId: { in: dto.userIds },
        isActive: true,
      },
    });

    if (existingAssignments.length > 0) {
      const assignedUserIds = existingAssignments.map((a) => a.userId);
      throw new ConflictException(
        `Users already assigned to this project: ${assignedUserIds.join(', ')}`,
      );
    }

    // Create assignments - use each user's role slug
    const assignments = await this.prisma.$transaction(
      users.map((user) =>
        this.prisma.projectAssignment.create({
          data: {
            userId: user.id,
            projectId,
            role: user.role.slug, // Use user's actual role
          },
          include: {
            user: {
              include: {
                role: true,
              },
            },
          },
        }),
      ),
    );

    this.logger.log(
      `Successfully assigned ${assignments.length} users to project ${projectId}`,
    );

    return assignments.map((a) => this.mapToAssignmentResponse(a));
  }

  /**
   * Unassign a user from a project
   */
  async unassignUserFromProject(
    projectId: string,
    userId: string,
  ): Promise<void> {
    this.logger.log(`Unassigning user ${userId} from project ${projectId}`);

    const assignment = await this.prisma.projectAssignment.findFirst({
      where: {
        projectId,
        userId,
        isActive: true,
      },
    });

    if (!assignment) {
      throw new NotFoundException(
        `Assignment not found for user ${userId} in project ${projectId}`,
      );
    }

    // Soft delete by setting isActive to false
    await this.prisma.projectAssignment.update({
      where: { id: assignment.id },
      data: { isActive: false },
    });

    this.logger.log(
      `Successfully unassigned user ${userId} from project ${projectId}`,
    );
  }

  /**
   * Get assigned users for a project, grouped by role
   */
  async getAssignedUsers(projectId: string): Promise<AssignedUsersGroupedDto> {
    this.logger.log(`Fetching assigned users for project ${projectId}`);

    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException(`Project with ID ${projectId} not found`);
    }

    const assignments = await this.prisma.projectAssignment.findMany({
      where: {
        projectId,
        isActive: true,
      },
      include: {
        user: {
          include: {
            role: true,
          },
        },
      },
      orderBy: {
        assignedAt: 'asc',
      },
    });

    // Group by role
    const grouped: AssignedUsersGroupedDto = {
      project_manager: assignments
        .filter((a) => a.role === 'project_manager')
        .map((a) => this.mapToAssignmentResponse(a)),
      foreman: assignments
        .filter((a) => a.role === 'foreman')
        .map((a) => this.mapToAssignmentResponse(a)),
      quantity_surveyor: assignments
        .filter((a) => a.role === 'quantity_surveyor')
        .map((a) => this.mapToAssignmentResponse(a)),
    };

    return grouped;
  }

  /**
   * Get projects assigned to current user (for mobile)
   */
  async getMyAssignedProjects(
    currentUser: User,
  ): Promise<MyProjectsResponseDto[]> {
    this.logger.log(`Fetching assigned projects for user ${currentUser.email}`);

    // Get projects assigned to this user
    const assignments = await this.prisma.projectAssignment.findMany({
      where: {
        userId: currentUser.id,
        isActive: true,
      },
      include: {
        project: true,
      },
      orderBy: {
        assignedAt: 'desc',
      },
    });

    this.logger.log(
      `Found ${assignments.length} assigned projects for user ${currentUser.email}`,
    );

    return assignments.map((assignment) => ({
      id: assignment.project.id,
      projectName: assignment.project.projectName,
      d365ProjectId: assignment.project.d365ProjectId,
      status: assignment.project.status,
      location: assignment.project.location,
      Latitude: assignment.project.Latitude,
      Longitude: assignment.project.Longitude,
      myRole: assignment.role,
      assignedAt: assignment.assignedAt,
      startDate: assignment.project.startDate,
      expectedEndDate: assignment.project.expectedEndDate,
    }));
  }

  /**
   * Get projects assigned to a specific user
   */
  async getUserAssignedProjects(
    userId: string,
  ): Promise<MyProjectsResponseDto[]> {
    this.logger.log(`Fetching assigned projects for user ${userId}`);

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    const assignments = await this.prisma.projectAssignment.findMany({
      where: {
        userId,
        isActive: true,
      },
      include: {
        project: true,
      },
      orderBy: {
        assignedAt: 'desc',
      },
    });

    return assignments.map((assignment) => ({
      id: assignment.project.id,
      projectName: assignment.project.projectName,
      d365ProjectId: assignment.project.d365ProjectId,
      status: assignment.project.status,
      location: assignment.project.location,
      Latitude: assignment.project.Latitude,
      Longitude: assignment.project.Longitude,
      myRole: assignment.role,
      assignedAt: assignment.assignedAt,
      startDate: assignment.project.startDate,
      expectedEndDate: assignment.project.expectedEndDate,
    }));
  }

  /**
   * Map database result to response DTO
   */
  private mapToAssignmentResponse(
    assignment: any,
  ): ProjectAssignmentResponseDto {
    return {
      id: assignment.id,
      userId: assignment.userId,
      projectId: assignment.projectId,
      role: assignment.role,
      assignedAt: assignment.assignedAt,
      user: {
        id: assignment.user.id,
        email: assignment.user.email,
        firstName: assignment.user.firstName,
        lastName: assignment.user.lastName,
      },
    };
  }
}
