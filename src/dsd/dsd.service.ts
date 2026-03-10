import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma';
import {
  CreateDsdDto,
  CompleteDsdDto,
  ApproveDsdDto,
  DsdFilterDto,
  DsdResponseDto,
  DsdByProjectFilterDto,
} from './dto';
import { ActivityStatus, DsdStatus } from '../common/enums';

@Injectable()
export class DsdService {
  private readonly logger = new Logger(DsdService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new DSD record when foreman starts working
   * @param createDsdDto - Data for creating DSD
   * @param userId - ID of the user creating the DSD (foreman)
   * @returns Created DSD record
   */
  async create(
    createDsdDto: CreateDsdDto,
    userId: string,
  ): Promise<DsdResponseDto> {
    this.logger.log(
      `Creating DSD for activity: ${createDsdDto.activityId} by user: ${userId}`,
    );

    // Verify that the activity exists
    const activity = await this.prisma.activity.findUnique({
      where: { id: createDsdDto.activityId },
    });

    if (!activity) {
      throw new NotFoundException(
        `Activity with ID ${createDsdDto.activityId} not found`,
      );
    }

    // Validate employee IDs if provided
    if (createDsdDto.employees && createDsdDto.employees.length > 0) {
      // Check for duplicate employee IDs in the request
      const employeeIds = createDsdDto.employees;
      const uniqueEmployeeIds = [...new Set(employeeIds)];
      if (uniqueEmployeeIds.length !== employeeIds.length) {
        const duplicates = employeeIds.filter(
          (id, index) => employeeIds.indexOf(id) !== index,
        );
        throw new BadRequestException(
          `Duplicate employee ID(s) found in request: ${[...new Set(duplicates)].join(', ')}`,
        );
      }

      const employees = await this.prisma.employee.findMany({
        where: {
          id: { in: createDsdDto.employees },
        },
      });

      const foundEmployeeIds = employees.map((e) => e.id);
      const missingEmployeeIds = createDsdDto.employees.filter(
        (id) => !foundEmployeeIds.includes(id),
      );

      if (missingEmployeeIds.length > 0) {
        throw new NotFoundException(
          `Employee(s) with ID(s) ${missingEmployeeIds.join(', ')} not found`,
        );
      }

      // Check if any employee is already assigned to an active DSD (IN_PROGRESS)
      // First, get all active DSDs
      const activeDsdIds = await this.prisma.dsd.findMany({
        where: {
          dsdStatus: DsdStatus.IN_PROGRESS,
        },
        select: { id: true },
      });

      if (activeDsdIds.length > 0) {
        // Check if any of the provided employees are in those active DSDs
        const existingAssignments =
          await this.prisma.dsdEmployeeTimesheet.findMany({
            where: {
              employeeId: { in: createDsdDto.employees },
              dsdId: { in: activeDsdIds.map((d) => d.id) },
            },
            select: {
              employeeId: true,
              dsdId: true,
            },
          });

        if (existingAssignments.length > 0) {
          const duplicateEmployeeIds = [
            ...new Set(existingAssignments.map((ea) => ea.employeeId)),
          ];
          throw new BadRequestException(
            `Employee(s) with ID(s) ${duplicateEmployeeIds.join(', ')} are already assigned to active DSD(s). Please complete or approve existing DSDs first.`,
          );
        }
      }
    }

    // Validate asset IDs if provided
    if (createDsdDto.assets && createDsdDto.assets.length > 0) {
      // Check for duplicate asset IDs in the request
      const assetIds = createDsdDto.assets;
      const uniqueAssetIds = [...new Set(assetIds)];
      if (uniqueAssetIds.length !== assetIds.length) {
        const duplicates = assetIds.filter(
          (id, index) => assetIds.indexOf(id) !== index,
        );
        throw new BadRequestException(
          `Duplicate asset ID(s) found in request: ${[...new Set(duplicates)].join(', ')}`,
        );
      }

      const assets = await this.prisma.asset.findMany({
        where: {
          id: { in: createDsdDto.assets },
        },
      });

      const foundAssetIds = assets.map((a) => a.id);
      const missingAssetIds = createDsdDto.assets.filter(
        (id) => !foundAssetIds.includes(id),
      );

      if (missingAssetIds.length > 0) {
        throw new NotFoundException(
          `Asset(s) with ID(s) ${missingAssetIds.join(', ')} not found`,
        );
      }

      // Check if any asset is already assigned to an active DSD (IN_PROGRESS)
      // First, get all active DSDs
      const activeDsdIds = await this.prisma.dsd.findMany({
        where: {
          dsdStatus: DsdStatus.IN_PROGRESS,
        },
        select: { id: true },
      });

      if (activeDsdIds.length > 0) {
        // Check if any of the provided assets are in those active DSDs
        const existingAssetAssignments =
          await this.prisma.dsdAssetsTimesheet.findMany({
            where: {
              assetId: { in: createDsdDto.assets },
              dsdId: { in: activeDsdIds.map((d) => d.id) },
            },
            select: {
              assetId: true,
              dsdId: true,
            },
          });

        if (existingAssetAssignments.length > 0) {
          const duplicateAssetIds = [
            ...new Set(existingAssetAssignments.map((ea) => ea.assetId)),
          ];
          throw new BadRequestException(
            `Asset(s) with ID(s) ${duplicateAssetIds.join(', ')} are already assigned to active DSD(s). Please complete or approve existing DSDs first.`,
          );
        }
      }
    }

    // Create DSD first
    const dsd = await this.prisma.dsd.create({
      data: {
        activityId: createDsdDto.activityId,
        photobeforeUrl: createDsdDto.photobeforeUrl,
        startTime: new Date(),
        dsdStatus: DsdStatus.IN_PROGRESS,
        submittedById: userId,
      },
    });

    // Update activity status to IN_PROGRESS
    await this.prisma.activity.update({
      where: { id: createDsdDto.activityId },
      data: { status: ActivityStatus.IN_PROGRESS },
    });

    // Create employees if provided
    if (createDsdDto.employees && createDsdDto.employees.length > 0) {
      await this.prisma.dsdEmployeeTimesheet.createMany({
        data: createDsdDto.employees.map((employeeId) => ({
          dsdId: dsd.id,
          employeeId: employeeId,
        })),
      });
    }

    // Create assets if provided
    if (createDsdDto.assets && createDsdDto.assets.length > 0) {
      await this.prisma.dsdAssetsTimesheet.createMany({
        data: createDsdDto.assets.map((assetId) => ({
          dsdId: dsd.id,
          assetId: assetId,
        })),
      });
    }

    this.logger.log(`DSD created successfully with ID: ${dsd.id}`);

    // Fetch employees and assets for response
    const employees = await this.prisma.dsdEmployeeTimesheet.findMany({
      where: { dsdId: dsd.id },
    });
    const assets = await this.prisma.dsdAssetsTimesheet.findMany({
      where: { dsdId: dsd.id },
    });

    // Fetch activity information with project
    const activityInfo = await this.prisma.activity.findUnique({
      where: { id: dsd.activityId },
      select: {
        name: true,
        projectId: true,
        project: {
          select: {
            d365ProjectId: true,
          },
        },
      },
    });

    return this.mapToDsdResponseDto(
      dsd,
      employees,
      assets,
      activityInfo?.name,
      activityInfo?.projectId,
      activityInfo?.project?.d365ProjectId,
    );
  }

  /**
   * Get all DSD records with optional filtering and pagination
   * @param filterDto - Filter criteria and pagination options
   * @returns Paginated list of DSD records with total count
   */
  async findAll(
    filterDto: DsdFilterDto,
  ): Promise<{ data: DsdResponseDto[]; total: number }> {
    this.logger.log(`Fetching DSDs with filters: ${JSON.stringify(filterDto)}`);

    const where: Prisma.dsdWhereInput = {};

    // Search by DSD ID (partial match)
    if (filterDto.dsdId) {
      where.id = {
        contains: filterDto.dsdId,
      };
    }

    // Filter by status
    if (filterDto.dsdStatus) {
      where.dsdStatus = filterDto.dsdStatus;
    }

    // Filter by activity ID
    if (filterDto.activityId) {
      where.activityId = filterDto.activityId;
    }

    const page = Number(filterDto.page) || 1;
    const limit = Number(filterDto.limit) || 10;
    const skip = (page - 1) * limit;

    // Get total count for pagination
    const total = await this.prisma.dsd.count({ where });

    // Get paginated data
    const dsds = await this.prisma.dsd.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      skip,
      take: limit,
    });

    // Fetch all activities for the DSDs to get activity name, number, and projectId
    const activityIds = [...new Set(dsds.map((dsd) => dsd.activityId))];
    const activities = await this.prisma.activity.findMany({
      where: {
        id: { in: activityIds },
      },
      select: {
        id: true,
        name: true,
        projectId: true,
        project: {
          select: {
            d365ProjectId: true,
          },
        },
      },
    });

    // Create a map for quick lookup
    const activityMap = new Map(activities.map((a) => [a.id, a]));

    // Manually fetch employees and assets for each DSD
    const results = await Promise.all(
      dsds.map(async (dsd) => {
        const employees = await this.prisma.dsdEmployeeTimesheet.findMany({
          where: { dsdId: dsd.id },
        });
        const assets = await this.prisma.dsdAssetsTimesheet.findMany({
          where: { dsdId: dsd.id },
        });
        const activity = activityMap.get(dsd.activityId);
        return await this.mapToDsdResponseDto(
          dsd,
          employees,
          assets,
          activity?.name,
          activity?.projectId,
          activity?.project?.d365ProjectId,
        );
      }),
    );

    return { data: results, total };
  }

  /**
   * Get a single DSD record by ID
   * @param id - DSD ID
   * @returns DSD record
   */
  async findOne(id: string): Promise<DsdResponseDto> {
    this.logger.log(`Fetching DSD with ID: ${id}`);

    const dsd = await this.prisma.dsd.findUnique({
      where: { id },
    });

    if (!dsd) {
      throw new NotFoundException(`DSD with ID ${id} not found`);
    }

    // Manually fetch employees and assets
    const employees = await this.prisma.dsdEmployeeTimesheet.findMany({
      where: { dsdId: id },
    });
    const assets = await this.prisma.dsdAssetsTimesheet.findMany({
      where: { dsdId: id },
    });

    // Fetch activity information with project
    const activityInfo = await this.prisma.activity.findUnique({
      where: { id: dsd.activityId },
      select: {
        name: true,
        projectId: true,
        project: {
          select: {
            d365ProjectId: true,
          },
        },
      },
    });

    return this.mapToDsdResponseDto(
      dsd,
      employees,
      assets,
      activityInfo?.name,
      activityInfo?.projectId,
      activityInfo?.project?.d365ProjectId,
    );
  }

  /**
   * Complete a DSD record when foreman ends shift
   * @param id - DSD ID
   * @param completeDsdDto - Completion data
   * @returns Updated DSD record
   */
  async complete(
    id: string,
    completeDsdDto: CompleteDsdDto,
  ): Promise<DsdResponseDto> {
    this.logger.log(`Completing DSD with ID: ${id}`);

    // Check if DSD exists and is in progress
    const existingDsd = await this.prisma.dsd.findUnique({
      where: { id },
    });

    if (!existingDsd) {
      throw new NotFoundException(`DSD with ID ${id} not found`);
    }

    // Get the activity to compare quantities
    const activity = await this.prisma.activity.findUnique({
      where: { id: existingDsd.activityId },
    });

    if (!activity) {
      throw new NotFoundException(
        `Activity with ID ${existingDsd.activityId} not found`,
      );
    }

    const endTime = new Date();

    // Update DSD and mark as completed
    await this.prisma.dsd.update({
      where: { id },
      data: {
        endTime,
        completedQuantity: completeDsdDto.completedQuantity,
        photoafterUrl: completeDsdDto.photoafterUrl,
        dsdStatus: DsdStatus.COMPLETED,
        submittedAt: new Date(),
      },
    });

    // Update activity status based on quantity comparison
    // If completed quantity equals activity quantity, mark as COMPLETED
    // Otherwise, keep as IN_PROGRESS
    const activityQuantity = activity.quantity || 0;
    const completedQuantity = completeDsdDto.completedQuantity || 0;
    const newActivityStatus =
      completedQuantity === activityQuantity
        ? ActivityStatus.COMPLETED
        : ActivityStatus.IN_PROGRESS;

    await this.prisma.activity.update({
      where: { id: existingDsd.activityId },
      data: { status: newActivityStatus },
    });

    // Update employee hours if provided
    if (completeDsdDto.employeeHours) {
      for (const [employeeId, hoursWorked] of Object.entries(
        completeDsdDto.employeeHours,
      )) {
        await this.prisma.dsdEmployeeTimesheet.updateMany({
          where: {
            dsdId: id,
            employeeId: employeeId,
          },
          data: {
            hoursWorked: hoursWorked,
          },
        });
      }
    }

    // Update asset hours if provided
    if (completeDsdDto.assetHours) {
      for (const [assetId, hoursUsed] of Object.entries(
        completeDsdDto.assetHours,
      )) {
        await this.prisma.dsdAssetsTimesheet.updateMany({
          where: {
            dsdId: id,
            assetId: assetId,
          },
          data: {
            hoursUsed: hoursUsed,
          },
        });
      }
    }

    // Fetch updated DSD with all relationships
    const finalDsd = await this.prisma.dsd.findUnique({
      where: { id },
    });

    const employees = await this.prisma.dsdEmployeeTimesheet.findMany({
      where: { dsdId: id },
    });
    const assets = await this.prisma.dsdAssetsTimesheet.findMany({
      where: { dsdId: id },
    });

    // Fetch activity information
    const activityInfo = await this.prisma.activity.findUnique({
      where: { id: finalDsd!.activityId },
      select: {
        name: true,
        projectId: true,
        project: {
          select: {
            d365ProjectId: true,
          },
        },
      },
    });

    this.logger.log(`DSD completed successfully with ID: ${id}`);
    return await this.mapToDsdResponseDto(
      finalDsd!,
      employees,
      assets,
      activityInfo?.name,
      activityInfo?.projectId,
      activityInfo?.project?.d365ProjectId,
    );
  }

  /**
   * Approve or reject a DSD record by Project Manager
   * @param id - DSD ID
   * @param approveDsdDto - Approval data
   * @param userId - ID of the user approving (project manager)
   * @returns Updated DSD record
   */
  async approveDsd(
    id: string,
    approveDsdDto: ApproveDsdDto,
    userId: string,
  ): Promise<DsdResponseDto> {
    this.logger.log(`Approving DSD with ID: ${id}`);

    // Check if DSD exists and is completed
    const existingDsd = await this.prisma.dsd.findUnique({
      where: { id },
    });

    if (!existingDsd) {
      throw new NotFoundException(`DSD with ID ${id} not found`);
    }

    if ((existingDsd.dsdStatus as DsdStatus) !== DsdStatus.COMPLETED) {
      throw new BadRequestException(
        'DSD must be in COMPLETED status before it can be approved',
      );
    }

    // Update DSD with approval information
    const updatedDsd = await this.prisma.dsd.update({
      where: { id },
      data: {
        dsdStatus: DsdStatus.APPROVED,
        approverNotes: approveDsdDto.approverNotes,
        approvedById: userId,
        approvedAt: new Date(),
      },
    });

    // Manually fetch employees and assets
    const employees = await this.prisma.dsdEmployeeTimesheet.findMany({
      where: { dsdId: id },
    });
    const assets = await this.prisma.dsdAssetsTimesheet.findMany({
      where: { dsdId: id },
    });

    // Fetch activity information with project
    const activityInfo = await this.prisma.activity.findUnique({
      where: { id: updatedDsd.activityId },
      select: {
        name: true,
        projectId: true,
        project: {
          select: {
            d365ProjectId: true,
          },
        },
      },
    });

    this.logger.log(`DSD approved successfully with ID: ${id}`);
    return await this.mapToDsdResponseDto(
      updatedDsd,
      employees,
      assets,
      activityInfo?.name,
      activityInfo?.projectId,
      activityInfo?.project?.d365ProjectId,
    );
  }

  /**
   * Get DSDs grouped by project with counts and details
   * @param filterDto - Filter and pagination options
   * @returns Paginated array of projects with their DSD counts and details
   */
  async getDsdsByProject(filterDto: DsdByProjectFilterDto): Promise<{
    data: Array<{
      projectId: string;
      projectName: string;
      dsdCount: number;
      inProgressCount: number;
      completedCount: number;
      approvedCount: number;
      dsds: DsdResponseDto[];
    }>;
    total: number;
  }> {
    this.logger.log(
      `Fetching DSDs grouped by project with filters: ${JSON.stringify(filterDto)}`,
    );

    // Build where clause for DSDs filtering
    const dsdWhere: Prisma.dsdWhereInput = {};

    // Filter by status if provided
    if (filterDto.dsdStatus) {
      dsdWhere.dsdStatus = filterDto.dsdStatus;
    }

    // Get all DSDs with optional status filter
    const dsds = await this.prisma.dsd.findMany({
      where: dsdWhere,
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Get all activities to map activityId to projectId
    const activities = await this.prisma.activity.findMany({
      select: {
        id: true,
        projectId: true,
        name: true,
        project: {
          select: {
            d365ProjectId: true,
          },
        },
      },
    });

    // Get all projects (optionally filtered by projectId and/or search)
    const projectWhere: Prisma.ProjectWhereInput = {};
    if (filterDto.projectId) {
      projectWhere.id = filterDto.projectId;
    }
    if (filterDto.search) {
      projectWhere.OR = [
        {
          projectName: {
            contains: filterDto.search,
            mode: 'insensitive',
          },
        },
        {
          d365ProjectId: {
            contains: filterDto.search,
            mode: 'insensitive',
          },
        },
      ];
    }

    const projects = await this.prisma.project.findMany({
      where: projectWhere,
      select: {
        id: true,
        projectName: true,
      },
    });

    // Create lookup maps
    const activityMap = new Map(activities.map((a) => [a.id, a]));
    const projectMap = new Map(projects.map((p) => [p.id, p]));
    const projectDsdMap = new Map<
      string,
      {
        projectId: string;
        projectName: string;
        dsdCount: number;
        inProgressCount: number;
        completedCount: number;
        approvedCount: number;
        dsds: DsdResponseDto[];
      }
    >();

    // Group DSDs by project
    for (const dsd of dsds) {
      const activity = activityMap.get(dsd.activityId);
      if (!activity) continue;

      const project = projectMap.get(activity.projectId);
      if (!project) continue;

      const projectId = project.id;
      const projectName = project.projectName;

      if (!projectDsdMap.has(projectId)) {
        projectDsdMap.set(projectId, {
          projectId,
          projectName,
          dsdCount: 0,
          inProgressCount: 0,
          completedCount: 0,
          approvedCount: 0,
          dsds: [],
        });
      }

      const projectData = projectDsdMap.get(projectId);
      if (!projectData) continue;

      projectData.dsdCount++;

      // Count by status
      if (dsd.dsdStatus === 'IN_PROGRESS') {
        projectData.inProgressCount++;
      } else if (dsd.dsdStatus === 'COMPLETED') {
        projectData.completedCount++;
      } else if (dsd.dsdStatus === 'APPROVED') {
        projectData.approvedCount++;
      }

      // Fetch employees and assets for this DSD
      const employees = await this.prisma.dsdEmployeeTimesheet.findMany({
        where: { dsdId: dsd.id },
      });
      const assets = await this.prisma.dsdAssetsTimesheet.findMany({
        where: { dsdId: dsd.id },
      });

      projectData.dsds.push(
        await this.mapToDsdResponseDto(
          dsd,
          employees,
          assets,
          activity.name,
          activity.projectId,
          activity.project?.d365ProjectId,
        ),
      );
    }

    // Convert to array and apply pagination
    const allResults = Array.from(projectDsdMap.values());
    const total = allResults.length;

    const page = Number(filterDto.page ?? 1);
    const limit = Number(filterDto.limit ?? 10);
    const skip = (page - 1) * limit;

    const paginatedResults = allResults.slice(skip, skip + limit);

    return { data: paginatedResults, total };
  }

  /**
   * Get DSDs grouped by activity with counts and details
   * @returns Array of activities with their DSD counts and details
   */
  async getDsdsByActivity(): Promise<
    Array<{
      activityId: string;
      activityName: string;
      projectId: string;
      projectName: string;
      dsdCount: number;
      inProgressCount: number;
      completedCount: number;
      approvedCount: number;
      dsds: DsdResponseDto[];
    }>
  > {
    this.logger.log('Fetching DSDs grouped by activity');

    // Get all DSDs
    const dsds = await this.prisma.dsd.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Get all activities with their projects
    const activities = await this.prisma.activity.findMany({
      select: {
        id: true,
        name: true,
        projectId: true,
        project: {
          select: {
            d365ProjectId: true,
          },
        },
      },
    });

    // Get all projects
    const projects = await this.prisma.project.findMany({
      select: {
        id: true,
        projectName: true,
      },
    });

    // Create lookup maps
    const activityMap = new Map(activities.map((a) => [a.id, a]));
    const projectMap = new Map(projects.map((p) => [p.id, p]));
    const activityDsdMap = new Map<
      string,
      {
        activityId: string;
        activityName: string;
        projectId: string;
        projectName: string;
        dsdCount: number;
        inProgressCount: number;
        completedCount: number;
        approvedCount: number;
        dsds: DsdResponseDto[];
      }
    >();

    // Group DSDs by activity
    for (const dsd of dsds) {
      const activity = activityMap.get(dsd.activityId);
      if (!activity) continue;

      const project = projectMap.get(activity.projectId);
      if (!project) continue;

      const activityId = dsd.activityId;
      const activityName = activity.name;
      const projectId = activity.projectId;
      const projectName = project.projectName;

      if (!activityDsdMap.has(activityId)) {
        activityDsdMap.set(activityId, {
          activityId,
          activityName,
          projectId,
          projectName,
          dsdCount: 0,
          inProgressCount: 0,
          completedCount: 0,
          approvedCount: 0,
          dsds: [],
        });
      }

      const activityData = activityDsdMap.get(activityId);
      if (!activityData) continue;

      activityData.dsdCount++;

      // Count by status
      if (dsd.dsdStatus === 'IN_PROGRESS') {
        activityData.inProgressCount++;
      } else if (dsd.dsdStatus === 'COMPLETED') {
        activityData.completedCount++;
      } else if (dsd.dsdStatus === 'APPROVED') {
        activityData.approvedCount++;
      }

      // Fetch employees and assets for this DSD
      const employees = await this.prisma.dsdEmployeeTimesheet.findMany({
        where: { dsdId: dsd.id },
      });
      const assets = await this.prisma.dsdAssetsTimesheet.findMany({
        where: { dsdId: dsd.id },
      });

      activityData.dsds.push(
        await this.mapToDsdResponseDto(
          dsd,
          employees,
          assets,
          activity.name,
          activity.projectId,
          activity.project?.d365ProjectId,
        ),
      );
    }

    return Array.from(activityDsdMap.values());
  }

  /**
   * Map Prisma DSD object to DsdResponseDto
   * @param dsd - Prisma DSD object
   * @param employees - Array of employee timesheet records
   * @param assets - Array of asset timesheet records
   * @param activityName - Optional activity name
   * @param projectId - Optional project ID
   * @param d365ProjectId - Optional D365 project ID
   * @returns DsdResponseDto
   */
  private async mapToDsdResponseDto(
    dsd: Prisma.dsdGetPayload<Record<string, never>>,
    employees: Prisma.dsdEmployeeTimesheetGetPayload<Record<string, never>>[],
    assets: Prisma.dsdAssetsTimesheetGetPayload<Record<string, never>>[],
    activityName?: string | null,
    projectId?: string | null,
    d365ProjectId?: string | null,
  ): Promise<DsdResponseDto> {
    // Fetch submitter details
    let submittedByName: string | null = null;
    let submittedByEmployeeId: string | null = null;
    if (dsd.submittedById) {
      const submitter = await this.prisma.user.findUnique({
        where: { id: dsd.submittedById },
        select: { firstName: true, lastName: true, employeeId: true },
      });
      if (submitter) {
        submittedByName = `${submitter.firstName} ${submitter.lastName}`;
        submittedByEmployeeId = submitter.employeeId;
      }
    }

    // Fetch approver details
    let approvedByName: string | null = null;
    let approvedByEmployeeId: string | null = null;
    if (dsd.approvedById) {
      const approver = await this.prisma.user.findUnique({
        where: { id: dsd.approvedById },
        select: { firstName: true, lastName: true, employeeId: true },
      });
      if (approver) {
        approvedByName = `${approver.firstName} ${approver.lastName}`;
        approvedByEmployeeId = approver.employeeId;
      }
    }
    // Fetch employee details to get names and employeeId (external ID)
    const employeeSystemIds = employees.map((e) => e.employeeId);
    const employeeDetails = await this.prisma.employee.findMany({
      where: { id: { in: employeeSystemIds } },
      select: { id: true, employeeId: true, firstName: true, lastName: true },
    });
    const employeeMap = new Map(
      employeeDetails.map((e) => [
        e.id,
        {
          name: `${e.firstName} ${e.lastName}`,
          employeeId: e.employeeId,
        },
      ]),
    );

    // Fetch asset details to get names and assetId (external ID)
    const assetSystemIds = assets
      .map((a) => a.assetId)
      .filter((id): id is string => id !== null);
    const assetDetails = await this.prisma.asset.findMany({
      where: { id: { in: assetSystemIds } },
      select: { id: true, assetId: true, assetSubTypeId: true },
    });
    const assetMap = new Map(
      assetDetails.map((a) => [
        a.id,
        {
          name: a.assetSubTypeId,
          assetId: a.assetId,
        },
      ]),
    );

    return {
      id: dsd.id,
      startTime: dsd.startTime,
      endTime: dsd.endTime,
      completedQuantity: dsd.completedQuantity,
      dsdStatus: dsd.dsdStatus || DsdStatus.IN_PROGRESS,
      submittedById: dsd.submittedById,
      submittedByName: submittedByName,
      submittedByEmployeeId: submittedByEmployeeId,
      submittedAt: dsd.submittedAt,
      approvedById: dsd.approvedById,
      approvedByName: approvedByName,
      approvedByEmployeeId: approvedByEmployeeId,
      approvedAt: dsd.approvedAt,
      approverNotes: dsd.approverNotes,
      photobeforeUrl: dsd.photobeforeUrl,
      photoafterUrl: dsd.photoafterUrl,
      activityId: dsd.activityId,
      activityName: activityName,
      projectId: projectId,
      d365ProjectId: d365ProjectId,
      employees:
        employees.map((e) => {
          const empData = employeeMap.get(e.employeeId);
          return {
            ...e,
            employeeId: empData?.employeeId || '',
            employeeName: empData?.name || null,
          };
        }) || [],
      assets:
        assets.map((a) => {
          const assetData = a.assetId ? assetMap.get(a.assetId) : null;
          return {
            ...a,
            assetId: assetData?.assetId || null,
            assetName: assetData?.name || null,
          };
        }) || [],
      createdAt: dsd.createdAt,
      updatedAt: dsd.updatedAt,
    };
  }
}
