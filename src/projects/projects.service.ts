/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-argument */

import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma';
import { DynamicsService } from '../dynamics/dynamics.service';
import { ActivityStatus } from '../common/enums';
import {
  QUEUES,
  QUEUE_JOBS,
  ProjectSyncJobData,
  ManualProjectCreateJobData,
} from './queue/queue.constants';
import { DynamicsEntityResponseDto, DynamicsQueryDto } from '../dynamics/dto';
import {
  SyncResponseDto,
  ProjectResponseDto,
  JobStatusResponseDto,
  JobListQueryDto,
  MainActivityQueryDto,
  SubActivityQueryDto,
  ProjectQueryDto,
  CreateProjectDto,
} from './dto';
import {
  ProjectD365Mapper,
  ActivityD365Mapper,
  D365ProjectData,
  D365ProjectPlanRow,
  D365ProjectTaskRow,
  D365ProjBudgetLineRow,
} from './mappers';
import { CustomerAddressResponseDto } from './dto/customer-address.dto';
import { ActivityTreeNodeDto } from './dto/activity-tree.dto';

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly dynamicsService: DynamicsService,
    @InjectQueue(QUEUES.PROJECT_SYNC)
    private readonly projectSyncQueue: Queue<
      ProjectSyncJobData | ManualProjectCreateJobData
    >,
  ) {}

  async queueProjectSync(
    projectId: string,
    dataAreaId: string = 'ps',
  ): Promise<SyncResponseDto> {
    this.logger.log(
      `Queueing project sync for projectId: ${projectId}, dataAreaId: ${dataAreaId}`,
    );

    const jobId = `sync-${projectId}-${dataAreaId}-${Date.now()}`;

    // Create job record in database
    await this.prisma.projectSyncJob.create({
      data: {
        jobId,
        projectId,
        dataAreaId,
        status: 'WAITING',
        progress: 0,
        attempts: 0,
      },
    });

    // Add job to queue
    const job = await this.projectSyncQueue.add(
      QUEUE_JOBS.SYNC_FROM_D365,
      {
        projectId,
        dataAreaId,
        attemptNumber: 1,
      },
      {
        jobId,
        priority: 1, // Higher priority = processed first
      },
    );

    return {
      jobId: job.id as string,
      message: 'Project sync job has been queued successfully',
      projectId,
      dataAreaId,
    };
  }

  /**
   * Queue manual project creation (without D365 sync)
   */
  async queueManualProjectCreation(
    createProjectDto: CreateProjectDto,
  ): Promise<SyncResponseDto> {
    this.logger.log(
      `Queueing manual project creation for d365ProjectId: ${createProjectDto.d365ProjectId}${createProjectDto.fileWithoutComplexKey || createProjectDto.fileWithComplexKey ? ' with Excel files from S3' : ''}`,
    );

    const jobId = `create-${createProjectDto.d365ProjectId}-${Date.now()}`;

    // Create job record in database
    await this.prisma.projectSyncJob.create({
      data: {
        jobId,
        projectId: createProjectDto.d365ProjectId,
        dataAreaId: createProjectDto.dataAreaId || 'ps',
        status: 'WAITING',
        progress: 0,
        attempts: 0,
      },
    });

    // Save import file keys to project_import_files table if provided
    if (
      createProjectDto.fileWithoutComplexKey ||
      createProjectDto.fileWithComplexKey
    ) {
      // First check if project exists to get its database ID
      const existingProject = await this.prisma.project.findFirst({
        where: {
          d365ProjectId: createProjectDto.d365ProjectId,
        },
      });

      if (existingProject) {
        // Project exists, save with projectId
        await this.prisma.projectImportFile.create({
          data: {
            projectId: existingProject.id,
            fileWithoutComplexKey: createProjectDto.fileWithoutComplexKey,
            fileWithComplexKey: createProjectDto.fileWithComplexKey,
            status: 'PENDING',
          },
        });
      }
      // If project doesn't exist yet, we'll save it in the processor after project creation
    }

    // Add job to queue with S3 keys if provided
    const job = await this.projectSyncQueue.add(
      QUEUE_JOBS.MANUAL_CREATE,
      {
        d365ProjectId: createProjectDto.d365ProjectId,
        dataAreaId: createProjectDto.dataAreaId || 'ps',
        fileWithoutComplexKey: createProjectDto.fileWithoutComplexKey,
        fileWithComplexKey: createProjectDto.fileWithComplexKey,
        attemptNumber: 1,
      },
      {
        jobId,
        priority: 2, // Higher priority than sync jobs
      },
    );

    return {
      jobId: job.id as string,
      message:
        createProjectDto.fileWithoutComplexKey ||
        createProjectDto.fileWithComplexKey
          ? 'Project creation job with Excel files has been queued successfully'
          : 'Project creation job has been queued successfully',
      projectId: createProjectDto.d365ProjectId,
      dataAreaId: createProjectDto.dataAreaId || 'ps',
    };
  }

  /**
   * Create project manually (fetches from D365 and saves locally)
   */
  async createProjectManually(
    d365ProjectId: string,
    dataAreaId: string,
  ): Promise<any> {
    this.logger.log(
      `Creating project manually: ${d365ProjectId} from D365 (${dataAreaId})`,
    );

    try {
      // Check if project with same ID already exists
      const existingProject = await this.prisma.project.findFirst({
        where: {
          d365ProjectId: d365ProjectId,
        },
      });

      if (existingProject) {
        this.logger.warn(
          `Project with ID ${d365ProjectId} already exists. Returning existing project...`,
        );

        return {
          success: true,
          message: 'Project already exists',
          projectId: d365ProjectId,
          databaseId: existingProject.id,
          createdAt: new Date().toISOString(),
          isNew: false,
          localData: existingProject,
        };
      }

      // Fetch project details from D365
      this.logger.log(
        `Fetching project details from D365 for ${d365ProjectId}`,
      );
      const d365Project = await this.dynamicsService.getProjectById(
        d365ProjectId,
        dataAreaId,
      );

      if (!d365Project) {
        throw new Error(
          `Project ${d365ProjectId} not found in Dynamics 365 (${dataAreaId})`,
        );
      }

      // Create new project with D365 data
      const newProject = await this.prisma.project.create({
        data: {
          d365ProjectId: d365ProjectId,
          projectName:
            (d365Project.ProjName as string) ||
            (d365Project.ProjId as string) ||
            d365ProjectId,
          description: (d365Project.ProjDescription as string) || null,
          location: (d365Project.ProjLocation as string) || null,
          dataAreaId: dataAreaId,
          status: 'ACTIVE',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });

      this.logger.log(
        `💾 Project created in database with ID: ${newProject.id}`,
      );

      return {
        success: true,
        message: 'Project created successfully',
        projectId: d365ProjectId,
        databaseId: newProject.id,
        createdAt: new Date().toISOString(),
        isNew: true,
        localData: newProject,
      };
    } catch (error) {
      this.logger.error(
        `Failed to create project ${d365ProjectId}:`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  /**
   * Create activities from parsed Excel data
   */
  async createActivitiesFromExcel(
    projectDatabaseId: string,
    activities: any[],
  ): Promise<{ count: number; created: number; errors: string[] }> {
    this.logger.log(
      `Creating ${activities.length} activities for project ${projectDatabaseId}`,
    );

    const errors: string[] = [];
    let created = 0;

    // Build a map to track activity numbers to database IDs
    const activityNumberToIdMap = new Map<string, string>();

    try {
      // Sort activities by outline level (process parents before children)
      const sortedActivities = [...activities].sort(
        (a, b) => a.outlineLevel - b.outlineLevel,
      );

      // Process activities in order
      for (const activity of sortedActivities) {
        try {
          // Find parent activity ID if parentActivityNumber exists
          let parentId: string | undefined;
          if (
            activity.parentActivityNumber &&
            activityNumberToIdMap.has(activity.parentActivityNumber)
          ) {
            parentId = activityNumberToIdMap.get(activity.parentActivityNumber);
          }

          // Create unique taskElementId by including displaySequence to handle duplicates
          // Format: projectId-parent-activityNumber-sequence
          let taskElementId: string;
          if (activity.outlineLevel === 2 && activity.parentActivityNumber) {
            // Sub-activity: include parent, activityNumber AND sequence
            taskElementId = `${projectDatabaseId}-${activity.parentActivityNumber}-${activity.activityNumber || 'sub'}-${activity.displaySequence}`;
          } else {
            // Main activity: include activityNumber AND sequence
            taskElementId = `${projectDatabaseId}-${activity.activityNumber || 'main'}-${activity.displaySequence}`;
          }

          // Create activity in database
          const createdActivity = await this.prisma.activity.create({
            data: {
              projectId: projectDatabaseId,
              activityNumber: activity.activityNumber || null,
              taskElementId: taskElementId, // Unique identifier with parent context
              name: activity.name,
              description: activity.description || null,
              unit: activity.unit || null,
              quantity: activity.quantity || 0,
              outlineLevel: activity.outlineLevel || 1,
              displaySequence: activity.displaySequence || 0,
              status: activity.status || 'NOT_STARTED',
              parentId: parentId || null,
              BOQunitRate: activity.BOQunitRate || null,
              BOQamount: activity.BOQamount || null,
              BOQbudgetamount: activity.BOQbudgetamount || null,
            },
          });

          // Store mapping for parent-child relationships
          if (activity.activityNumber) {
            activityNumberToIdMap.set(
              activity.activityNumber,
              createdActivity.id,
            );
          }

          created++;
        } catch (error) {
          const errorMsg = `Failed to create activity ${activity.activityNumber || activity.name}: ${error instanceof Error ? error.message : String(error)}`;
          this.logger.error(errorMsg);
          errors.push(errorMsg);
        }
      }

      this.logger.log(
        `Successfully created ${created}/${activities.length} activities`,
      );

      return {
        count: activities.length,
        created,
        errors,
      };
    } catch (error) {
      this.logger.error(
        'Failed to create activities from Excel:',
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async syncProjectFromD365(
    projectId: string,
    dataAreaId: string,
  ): Promise<any> {
    this.logger.log(
      `Starting sync for project: ${projectId}, dataAreaId: ${dataAreaId}`,
    );

    try {
      // Step 1: Fetch project from Dynamics 365
      const d365Project = await this.dynamicsService.getProjectById(
        projectId,
        dataAreaId,
      );

      if (!d365Project) {
        throw new NotFoundException(
          `Project ${projectId} not found in Dynamics 365`,
        );
      }

      this.logger.log(
        `✅ Successfully fetched project from D365: ${projectId}`,
      );

      // Extract metadata for logging

      const metadata = ProjectD365Mapper.extractSyncMetadata(
        d365Project as D365ProjectData,
      );
      this.logger.debug(
        `D365 Metadata - ETag: ${metadata.etag}, Fields: ${metadata.syncedFields}`,
      );

      // Step 2: Transform D365 data using mapper

      const mappedData = ProjectD365Mapper.toLocalProject(
        d365Project as D365ProjectData,
        dataAreaId,
      );

      this.logger.log(
        `🔄 Transformed D365 data to local schema for project: ${mappedData.projectName}`,
      );

      // Step 3: Enrich with location data from customer address
      const locationData = await this.enrichProjectLocation(
        d365Project,
        dataAreaId,
        projectId,
      );

      // Merge location data with mapped project data
      const enrichedData = { ...mappedData, ...locationData };

      // Step 4: Persist to database (upsert based on d365ProjectId + dataAreaId)
      const existingProject = await this.prisma.project.findFirst({
        where: {
          d365ProjectId: mappedData.d365ProjectId ?? '',
          dataAreaId: mappedData.dataAreaId,
        },
      });

      const savedProject = existingProject
        ? await this.prisma.project.update({
            where: { id: existingProject.id },
            data: {
              projectName: enrichedData.projectName,
              description: enrichedData.description,
              status: enrichedData.status,
              startDate: enrichedData.startDate,
              endDate: enrichedData.endDate,
              expectedEndDate: enrichedData.expectedEndDate ?? null,
              projectType: enrichedData.projectType,
              location: enrichedData.location,
              locationCity: enrichedData.locationCity,
              locationFullAddress: enrichedData.locationFullAddress,
              customerAccount: enrichedData.customerAccount,
              Latitude: enrichedData.Latitude,
              Longitude: enrichedData.Longitude,
              updatedAt: new Date(),
            },
          })
        : await this.prisma.project.create({
            data: enrichedData,
          });

      this.logger.log(
        `💾 Project saved to database with ID: ${savedProject.id}`,
      );

      // Step 5: Return comprehensive result
      return {
        success: true,
        message: 'Project synced successfully from D365 and saved to database',
        projectId,
        dataAreaId,
        databaseId: savedProject.id,
        fetchedAt: new Date().toISOString(),
        savedToDatabase: true,
        d365Data: d365Project,
        localData: savedProject,
      };
    } catch (error) {
      this.logger.error(
        `Failed to sync project ${projectId}:`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }
  async getJobStatus(jobId: string): Promise<JobStatusResponseDto> {
    const job = await this.prisma.projectSyncJob.findUnique({
      where: { jobId },
    });

    if (!job) {
      throw new NotFoundException(`Job with ID ${jobId} not found`);
    }

    return job as JobStatusResponseDto;
  }

  async getAllJobs(query: JobListQueryDto): Promise<{
    data: JobStatusResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: {
      status?: string;
      projectId?: string;
      dataAreaId?: string;
    } = {};
    if (query.status) where.status = query.status;
    if (query.projectId) where.projectId = query.projectId;
    if (query.dataAreaId) where.dataAreaId = query.dataAreaId;

    const [jobs, total] = await Promise.all([
      this.prisma.projectSyncJob.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.projectSyncJob.count({ where }),
    ]);

    return {
      data: jobs as JobStatusResponseDto[],
      total,
      page,
      limit,
    };
  }

  async updateJobStatus(
    jobId: string,
    status: string,
    data?: {
      progress?: number;
      attempts?: number;
      errorMessage?: string;
      startedAt?: Date;
      completedAt?: Date;
    },
  ): Promise<void> {
    await this.prisma.projectSyncJob.update({
      where: { jobId },
      data: {
        status,
        ...data,
      },
    });
  }

  /**
   * Save project import files to database
   */
  async saveProjectImportFiles(
    projectId: string,
    fileWithoutComplexKey?: string,
    fileWithComplexKey?: string,
  ): Promise<{ id: string }> {
    // Check if entry already exists for this project
    const existing = await this.prisma.projectImportFile.findFirst({
      where: {
        projectId,
        status: 'PENDING',
      },
    });

    if (existing) {
      // Update existing entry
      const updated = await this.prisma.projectImportFile.update({
        where: { id: existing.id },
        data: {
          fileWithoutComplexKey,
          fileWithComplexKey,
          updatedAt: new Date(),
        },
      });
      return { id: updated.id };
    }

    // Create new entry
    const created = await this.prisma.projectImportFile.create({
      data: {
        projectId,
        fileWithoutComplexKey,
        fileWithComplexKey,
        status: 'PENDING',
      },
    });

    return { id: created.id };
  }

  /**
   * Update import file status
   */
  async updateImportFileStatus(
    importFileId: string,
    status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED',
  ): Promise<void> {
    await this.prisma.projectImportFile.update({
      where: { id: importFileId },
      data: { status, updatedAt: new Date() },
    });
  }

  /**
   * Get latest import files for a project
   */
  async getLatestProjectImportFiles(projectId: string): Promise<{
    fileWithoutComplexKey?: string;
    fileWithComplexKey?: string;
  } | null> {
    const latest = await this.prisma.projectImportFile.findFirst({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
      select: {
        fileWithoutComplexKey: true,
        fileWithComplexKey: true,
      },
    });

    if (!latest) {
      return null;
    }

    return {
      fileWithoutComplexKey: latest.fileWithoutComplexKey ?? undefined,
      fileWithComplexKey: latest.fileWithComplexKey ?? undefined,
    };
  }

  /**
   * Find all projects with optional location filter and pagination
   * @param query - Query parameters including location filter and pagination
   * @returns Paginated projects
   */
  async findAll(
    query: ProjectQueryDto,
    currentUser?: { id: string; role?: { slug: string }; roleSlug?: string },
  ): Promise<{
    data: ProjectResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    const page = Number(query.page) || 1;

    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    const where: any = {};

    // Filter by location
    if (query.location) {
      where.location = {
        contains: query.location,
        mode: 'insensitive' as const,
      };
    }

    // Search by id, d365ProjectId, or projectName (partial match)
    if (query.search) {
      where.OR = [
        {
          id: {
            contains: query.search,
            mode: 'insensitive' as const,
          },
        },
        {
          d365ProjectId: {
            contains: query.search,
            mode: 'insensitive' as const,
          },
        },
        {
          projectName: {
            contains: query.search,
            mode: 'insensitive' as const,
          },
        },
      ];
    }

    // Filter by user role: if user is foreman, QS, or PM, only show their assigned projects
    if (currentUser) {
      const restrictedRoles = [
        'foreman',
        'quantity_surveyor',
        'project_manager',
      ];

      // Assuming currentUser has populated role with slug
      const userRoleSlug = currentUser.role?.slug || currentUser.roleSlug;

      if (userRoleSlug && restrictedRoles.includes(userRoleSlug)) {
        // Get user's project IDs from assignments
        const userAssignments = await this.prisma.projectAssignment.findMany({
          where: {
            userId: currentUser.id,
            isActive: true,
          },
          select: {
            projectId: true,
          },
        });

        const assignedProjectIds = userAssignments.map((a) => a.projectId);

        // Add to where clause - user can only see their assigned projects
        where.id = {
          in: assignedProjectIds,
        };
      }
      // If user is super_admin or other role, they see all projects (no additional filter)
    }

    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.project.count({ where }),
    ]);

    // Add counts for super_admin and project_manager roles only
    let projectsWithCounts = projects as ProjectResponseDto[];

    if (currentUser) {
      const userRoleSlug = currentUser.role?.slug || currentUser.roleSlug;

      // Check if user is super_admin or project_manager
      const shouldIncludeCounts =
        userRoleSlug === 'super_admin' || userRoleSlug === 'project_manager';

      if (shouldIncludeCounts && projects.length > 0) {
        const projectIds = projects.map((p) => p.id);

        // Get all activities for these projects first
        const activities = await this.prisma.activity.findMany({
          where: { projectId: { in: projectIds } },
          select: { id: true, projectId: true },
        });

        const activityIds = activities.map((a) => a.id);
        const activityProjectMap = new Map(
          activities.map((a) => [a.id, a.projectId]),
        );

        // Get counts in parallel for better performance
        const [foremanCounts, qsCounts] = await Promise.all([
          // Count foremen per project
          this.prisma.projectAssignment.groupBy({
            by: ['projectId'],
            where: {
              projectId: { in: projectIds },
              role: 'foreman',
              isActive: true,
            },
            _count: {
              id: true,
            },
          }),
          // Count QS per project
          this.prisma.projectAssignment.groupBy({
            by: ['projectId'],
            where: {
              projectId: { in: projectIds },
              role: 'quantity_surveyor',
              isActive: true,
            },
            _count: {
              id: true,
            },
          }),
        ]);

        // Count completed DSDs per activity (separate to avoid type inference issues)
        const completedDsdCounts =
          activityIds.length > 0
            ? await this.prisma.dsd.groupBy({
                by: ['activityId'],
                where: {
                  activityId: { in: activityIds },
                  dsdStatus: 'COMPLETED',
                },
                _count: {
                  id: true,
                },
              })
            : [];

        // Create lookup maps for O(1) access
        const foremanCountMap = new Map(
          foremanCounts.map((c) => [c.projectId, c._count.id]),
        );
        const qsCountMap = new Map(
          qsCounts.map((c) => [c.projectId, c._count.id]),
        );

        // Count DSDs per project by aggregating from activities
        const dsdCountsByProject = new Map<string, number>();
        completedDsdCounts.forEach((dsd) => {
          const projectId = activityProjectMap.get(dsd.activityId);
          if (projectId) {
            dsdCountsByProject.set(
              projectId,
              (dsdCountsByProject.get(projectId) || 0) + dsd._count.id,
            );
          }
        });

        // Add counts to projects
        projectsWithCounts = projects.map((project) => ({
          ...project,
          foremanCount: foremanCountMap.get(project.id) || 0,
          qsCount: qsCountMap.get(project.id) || 0,
          completedDsdsCount: dsdCountsByProject.get(project.id) || 0,
        })) as ProjectResponseDto[];

        this.logger.log(
          `Added counts for ${projectsWithCounts.length} projects (user role: ${userRoleSlug})`,
        );
      }
    }

    return {
      data: projectsWithCounts,
      total,
      page,
      limit,
    };
  }

  async getMyProjects(
    query: ProjectQueryDto,
    currentUser: { id: string; role?: { slug: string }; roleSlug?: string },
  ): Promise<{
    data: ProjectResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    // Get user's project IDs from assignments
    const userAssignments = await this.prisma.projectAssignment.findMany({
      where: {
        userId: currentUser.id,
        isActive: true,
      },
      select: {
        projectId: true,
      },
    });

    const assignedProjectIds = userAssignments.map((a) => a.projectId);

    // If user has no assignments, return empty result
    if (assignedProjectIds.length === 0) {
      return {
        data: [],
        total: 0,
        page,
        limit,
      };
    }

    const where: any = {
      id: {
        in: assignedProjectIds,
      },
    };

    // Filter by location
    if (query.location) {
      where.location = {
        contains: query.location,
        mode: 'insensitive' as const,
      };
    }

    // Search by id, d365ProjectId, or projectName (partial match)
    if (query.search) {
      where.OR = [
        {
          id: {
            contains: query.search,
            mode: 'insensitive' as const,
          },
        },
        {
          d365ProjectId: {
            contains: query.search,
            mode: 'insensitive' as const,
          },
        },
        {
          projectName: {
            contains: query.search,
            mode: 'insensitive' as const,
          },
        },
      ];
    }

    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.project.count({ where }),
    ]);

    return {
      data: projects as ProjectResponseDto[],
      total,
      page,
      limit,
    };
  }

  async findOne(
    id: string,
    currentUser?: { id: string; role?: { slug: string }; roleSlug?: string },
  ): Promise<ProjectResponseDto> {
    const project = await this.prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException(`Project with ID ${id} not found`);
    }

    // Row-level access control: restricted roles can only view their assigned projects
    if (currentUser) {
      const restrictedRoles = [
        'foreman',
        'quantity_surveyor',
        'project_manager',
      ];
      const userRoleSlug = currentUser.role?.slug || currentUser.roleSlug;

      if (userRoleSlug && restrictedRoles.includes(userRoleSlug)) {
        const assignment = await this.prisma.projectAssignment.findFirst({
          where: {
            userId: currentUser.id,
            projectId: id,
            isActive: true,
          },
        });

        if (!assignment) {
          throw new ForbiddenException(
            'You do not have permission to access this project',
          );
        }
      }
    }

    return project as ProjectResponseDto;
  }

  /**
   * Fetch project plan tasks/subtasks from Dynamics 365 (TIProjectPlans) by ProjId.
   * Reuses Dynamics OData query pattern so $top, $skip, $orderby, $count still work.
   */
  async getProjectPlanTasks(
    projectId: string,
    query: DynamicsQueryDto,
  ): Promise<DynamicsEntityResponseDto> {
    const safeProjectId = projectId.replace(/'/g, "''");
    const baseFilter = `ProjId eq '${safeProjectId}'`;
    const combinedFilter = query.$filter
      ? `(${baseFilter}) and (${query.$filter})`
      : baseFilter;

    const finalQuery: DynamicsQueryDto = {
      ...query,
      $filter: combinedFilter,
    };

    return this.dynamicsService.queryEntity('TIProjectPlans', finalQuery);
  }

  /**
   * Sync project activities (tasks/subtasks) from D365 TIProjectPlans into local Activity table.
   * Runs as part of the project sync background job.
   */
  async syncProjectActivitiesFromD365(
    projectId: string,
    dataAreaId: string,
  ): Promise<{ count: number }> {
    // ESLint: Dynamic Prisma model access is intentional for activity model

    const activityClient = this.prisma[
      'activity' as keyof typeof this.prisma
    ] as any;

    // 1️⃣ Find local project
    const localProject = await this.prisma.project.findFirst({
      where: {
        d365ProjectId: projectId,
        dataAreaId: dataAreaId,
      },
    });

    if (!localProject) {
      this.logger.warn(
        `Cannot sync activities: local project not found for D365 project ${projectId} and dataAreaId ${dataAreaId}`,
      );
      return { count: 0 };
    }

    // 2️⃣ Fetch from D365
    const safeProjectId = projectId.replace(/'/g, "''");
    const odata = await this.dynamicsService.queryEntity('TIProjectPlans', {
      $filter: `ProjId eq '${safeProjectId}'`,
      $top: 10000,
    });

    const rows = odata.value as D365ProjectPlanRow[];
    if (!rows.length) {
      this.logger.log(
        `No TIProjectPlans records found for project ${projectId}`,
      );
      return { count: 0 };
    }

    this.logger.log(`D365 returned ${rows.length} activities`);

    // 2.1️⃣ Fetch ProjectTasks from D365
    this.logger.log(`Fetching ProjectTasks for project ${projectId}`);
    const projectTasksData = await this.dynamicsService.queryEntity(
      'ProjectTasks',
      {
        $filter: `ProjectId eq '${safeProjectId}'`,
        $top: 10000,
      },
    );
    const projectTasks = projectTasksData.value as D365ProjectTaskRow[];
    this.logger.log(`D365 returned ${projectTasks.length} project tasks`);

    // Build lookup: TaskElementId -> ProjectTask
    const projectTasksLookup = new Map<string, D365ProjectTaskRow>();
    for (const task of projectTasks) {
      if (task.TaskElementId) {
        projectTasksLookup.set(task.TaskElementId, task);
      }
    }

    // 2.2️⃣ Fetch ProjBudgetLines from D365
    this.logger.log(`Fetching ProjBudgetLines for project ${projectId}`);
    const budgetLinesData = await this.dynamicsService.queryEntity(
      'ProjBudgetLines',
      {
        $filter: `ProjId eq '${safeProjectId}'`,
        $top: 10000,
      },
    );
    const budgetLines = budgetLinesData.value as D365ProjBudgetLineRow[];
    this.logger.log(`D365 returned ${budgetLines.length} budget lines`);

    // Build lookup: ActivityNumber -> sum of TotalBudget
    const budgetLinesLookup = new Map<string, number>();
    for (const line of budgetLines) {
      if (line.ActivityNumber && line.TotalBudget !== undefined) {
        const current = budgetLinesLookup.get(line.ActivityNumber) || 0;
        budgetLinesLookup.set(line.ActivityNumber, current + line.TotalBudget);
      }
    }
    this.logger.log(
      `Aggregated budget for ${budgetLinesLookup.size} activity numbers`,
    );

    // 3️⃣ Split into upserts
    const activityUpserts = rows.map((row: D365ProjectPlanRow) => {
      const mapped = ActivityD365Mapper.toLocalActivityData(
        row,
        localProject.id,
        {
          projectTasksLookup,
          budgetLinesLookup,
        },
      );

      return activityClient.upsert({
        where: { taskElementId: mapped.taskElementId },
        update: mapped, // Don't update status - preserve internal status
        create: {
          ...mapped,
          status: ActivityStatus.NOT_STARTED, // Set default status only on creation
        },
      });
    });

    // 4️⃣ Execute all upserts without massive transaction
    const activities = await Promise.all(activityUpserts);

    // 5️⃣ Parent linking (second pass)
    type ActivitySelect = {
      id: string;
      taskId: string | null;
      parentTaskId: string | null;
      parentId: string | null;
    };

    const allForProject = (await activityClient.findMany({
      where: { projectId: localProject.id },
      select: { id: true, taskId: true, parentTaskId: true, parentId: true },
    })) as ActivitySelect[];

    const byTaskId = new Map<string, string>();
    for (const act of allForProject) {
      if (act.taskId) byTaskId.set(act.taskId, act.id);
    }

    // ✅ Correctly typed array of Promises
    const parentUpdates: Promise<unknown>[] = [];

    for (const act of allForProject) {
      if (!act.parentTaskId) continue;
      const parentId = byTaskId.get(act.parentTaskId);
      if (!parentId || parentId === act.parentId) continue;

      parentUpdates.push(
        activityClient.update({
          where: { id: act.id },
          data: { parentId },
        }) as Promise<unknown>,
      );
    }

    // 6️⃣ Execute parent updates in parallel
    if (parentUpdates.length) {
      await Promise.all(parentUpdates);
      this.logger.log(`Updated ${parentUpdates.length} parent relations`);
    }

    this.logger.log(
      `Synced ${activities.length} activities for project ${projectId}`,
    );

    return { count: activities.length };
  }

  /**
   * Sync project assets (leases) from D365 TILeaseTables into local asset table.
   * Runs as part of the project sync background job.
   */
  async syncProjectAssetsFromD365(
    projectId: string,
    dataAreaId: string,
  ): Promise<{ count: number }> {
    this.logger.log(
      `Starting asset sync for project: ${projectId}, dataAreaId: ${dataAreaId}`,
    );

    // 1️⃣ Find local project
    const localProject = await this.prisma.project.findFirst({
      where: {
        d365ProjectId: projectId,
        dataAreaId: dataAreaId,
      },
    });

    if (!localProject) {
      this.logger.warn(
        `Cannot sync assets: local project not found for D365 project ${projectId} and dataAreaId ${dataAreaId}`,
      );
      return { count: 0 };
    }

    // 2️⃣ Fetch from D365
    const odata = await this.dynamicsService.getAssets(projectId);

    type D365AssetRow = {
      Asset?: string;
      AssetSubTypeId?: string;
      LeaseNumber?: string;
      Currency?: string;
      LeaseType?: string;
      Fuel?: string;
      CustAccount?: string;
      CustProjId?: string;
      StartDate?: string;
      EndDate?: string;
      LeaseRate?: number;
      dataAreaId?: string;
    };

    const rows = odata.value as D365AssetRow[];
    if (!rows.length) {
      this.logger.log(
        `No assets found in D365 for project ${projectId}, skipping asset sync`,
      );
      return { count: 0 };
    }

    this.logger.log(`D365 returned ${rows.length} assets`);

    // 3️⃣ Map and upsert assets
    const assetUpserts = rows.map((row: D365AssetRow) => {
      const assetData = {
        assetId: row.Asset || '',
        assetSubTypeId: row.AssetSubTypeId || null,
        LeaseNumber: row.LeaseNumber || null,
        currencyCode: row.Currency || null,
        leaseType: row.LeaseType || null,
        fuel: row.Fuel || null,
        custAccount: row.CustAccount || '',
        custProjId: row.CustProjId || projectId,
        startDate: row.StartDate ? new Date(row.StartDate) : null,
        endDate: row.EndDate ? new Date(row.EndDate) : null,
        leaseRate: row.LeaseRate || null,
      };

      // Upsert based on assetId + custProjId
      return this.prisma.asset.upsert({
        where: {
          assetId_custProjId: {
            assetId: assetData.assetId,
            custProjId: assetData.custProjId,
          },
        },
        update: {
          assetSubTypeId: assetData.assetSubTypeId,
          LeaseNumber: assetData.LeaseNumber,
          currencyCode: assetData.currencyCode,
          leaseType: assetData.leaseType,
          fuel: assetData.fuel,
          custAccount: assetData.custAccount,
          startDate: assetData.startDate,
          endDate: assetData.endDate,
          leaseRate: assetData.leaseRate,
          updatedAt: new Date(),
        },
        create: assetData,
      });
    });

    // 4️⃣ Execute all upserts in parallel
    const assets = await Promise.all(assetUpserts);

    this.logger.log(`Synced ${assets.length} assets for project ${projectId}`);

    return { count: assets.length };
  }

  /**
   * Return local activity hierarchy (tasks & subtasks) for a given D365 ProjectID.
   */
  async getActivityTreeByD365ProjectId(projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { d365ProjectId: projectId },
    });

    if (!project) {
      throw new NotFoundException(
        `Local project not found for D365ProjectId ${projectId}`,
      );
    }

    type ActivityTreeData = {
      id: string;
      name: string;
      unit: string | null;
      quantity: number | null;
      BOQunitRate: number | null;
      BOQamount: number | null;
      BOQbudgetamount: number | null;
      status: string | null;
      outlineLevel: number | null;
      parentId: string | null;
    };

    const activityClient = this.prisma[
      'activity' as keyof typeof this.prisma
    ] as any;

    const activities = (await activityClient.findMany({
      where: { projectId: project.id },
      orderBy: [{ outlineLevel: 'asc' }, { displaySequence: 'asc' }],
    })) as ActivityTreeData[];

    const nodeMap = new Map<string, ActivityTreeNodeDto>();
    const roots: ActivityTreeNodeDto[] = [];

    for (const act of activities) {
      const node: ActivityTreeNodeDto = {
        id: act.id,
        name: act.name,
        unit: act.unit,
        quantity: act.quantity,
        BOQunitRate: act.BOQunitRate,
        BOQamount: act.BOQamount,
        BOQbudgetamount: act.BOQbudgetamount,
        status: act.status,
        outlineLevel: act.outlineLevel,
        children: [],
      };
      nodeMap.set(act.id, node);
    }

    for (const act of activities) {
      const node = nodeMap.get(act.id);
      if (!node) continue;
      if (!act.parentId) {
        roots.push(node);
      } else {
        const parentNode = nodeMap.get(act.parentId);
        if (parentNode) {
          parentNode.children.push(node);
        } else {
          roots.push(node);
        }
      }
    }

    return roots;
  }
  async getProjectMainTasks(
    projectId: string,
    query: MainActivityQueryDto,
  ): Promise<{ data: unknown[]; total: number; page: number; limit: number }> {
    const page = Number(query.page) || 1;

    const limit = Number(query.limit) || 500;
    const skip = (page - 1) * limit;

    const project = await this.prisma.project.findFirst({
      where: { d365ProjectId: projectId },
    });
    if (!project) {
      return { data: [], total: 0, page, limit };
    }

    const activityClient = this.prisma[
      'activity' as keyof typeof this.prisma
    ] as any;

    // Get total count

    const total = await activityClient.count({
      where: {
        projectId: project.id,
        outlineLevel: 1,
      },
    });

    const mainTasks = await activityClient.findMany({
      where: {
        projectId: project.id,
        outlineLevel: 1,
      },
      select: {
        id: true,
        name: true,
        unit: true,
        activityNumber: true,
        quantity: true,
        status: true,
      },
      orderBy: [{ displaySequence: 'asc' }],
      skip,
      take: limit,
    });

    // Get all activities to count subtasks for each main task

    const allActivities = await activityClient.findMany({
      where: {
        projectId: project?.id,
      },
      select: {
        id: true,
        parentId: true,
        outlineLevel: true,
      },
    });

    // Count subtasks for each main task
    const subtaskCounts = new Map<string, number>();

    for (const activity of allActivities) {
      if (activity.parentId && activity.outlineLevel > 1) {
        subtaskCounts.set(
          activity.parentId,

          (subtaskCounts.get(activity.parentId) || 0) + 1,
        );
      }
    }

    // Add subtask count to each main task

    const data = mainTasks.map((task: any) => ({
      ...task,

      subtaskCount: subtaskCounts.get(task.id) || 0,
    }));

    return { data, total, page, limit };
  }

  /**
   * Fetch only subtasks (outlineLevel > 1, parentId = mainTaskId) from local database.
   * @param mainTaskId - The ID of the main task
   * @param query - Pagination query
   * @returns Paginated subtasks
   */
  async getProjectSubtasksByMainTaskId(
    mainTaskId: string,
    query: SubActivityQueryDto,
  ): Promise<{ data: unknown[]; total: number; page: number; limit: number }> {
    const page = Number(query.page) || 1;

    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    const activityClient = this.prisma[
      'activity' as keyof typeof this.prisma
    ] as any;

    const where = {
      outlineLevel: { gt: 1 },
      parentId: mainTaskId,
    };

    // Get total count

    const total = await activityClient.count({ where });

    const data = await activityClient.findMany({
      where,
      select: {
        id: true,
        name: true,
        unit: true,
        activityNumber: true,
        quantity: true,
        BOQamount: true,
        BOQbudgetamount: true,
        BOQunitRate: true,
        status: true,
      },
      orderBy: [{ outlineLevel: 'asc' }, { displaySequence: 'asc' }],
      skip,
      take: limit,
    });

    return { data, total, page, limit };
  }
  private async enrichProjectLocation(
    d365Project: Record<string, unknown>,
    dataAreaId: string,
    projectId: string,
  ): Promise<{
    location?: string | null;
    locationCity?: string | null;
    locationFullAddress?: string | null;
    customerAccount?: string | null;
    Latitude?: number | null;
    Longitude?: number | null;
  }> {
    try {
      const customerAccount = d365Project.CustomerAccount as string;

      if (!customerAccount) {
        this.logger.debug(
          `Project ${projectId} has no CustomerAccount, skipping location enrichment`,
        );
        return {};
      }

      this.logger.debug(
        `Enriching project ${projectId} with location from customer ${customerAccount}`,
      );

      const addressData: CustomerAddressResponseDto =
        await this.getCustomerAddress(customerAccount, dataAreaId);

      // Determine location name priority: addressDescription > city > first part of address
      const location =
        addressData.addressDescription ||
        addressData.city ||
        this.extractLocationFromAddress(addressData.fullPrimaryAddress);

      const locationData = {
        location: location || null,
        locationCity: addressData.city || null,
        locationFullAddress: addressData.fullPrimaryAddress || null,
        customerAccount: customerAccount || null,
        Latitude: null as number | null,
        Longitude: null as number | null,
      };

      // Fetch warehouse location (Latitude/Longitude) using project ID as WarehouseId
      try {
        this.logger.debug(
          `Fetching warehouse location for project ${projectId}`,
        );
        const warehouseData =
          await this.dynamicsService.getWarehouse(projectId);

        if (warehouseData.value && warehouseData.value.length > 0) {
          const warehouse = warehouseData.value[0];
          locationData.Latitude =
            (warehouse.PrimaryAddressLatitude as number) || null;
          locationData.Longitude =
            (warehouse.PrimaryAddressLongitude as number) || null;

          this.logger.log(
            `✅ Warehouse coordinates fetched: Lat ${locationData.Latitude}, Long ${locationData.Longitude}`,
          );
        } else {
          this.logger.warn(
            `⚠️ No warehouse found for project ${projectId}, coordinates will be null`,
          );
        }
      } catch (warehouseError) {
        this.logger.warn(
          `Failed to fetch warehouse location for ${projectId}: ${warehouseError instanceof Error ? warehouseError.message : 'Unknown error'}`,
        );
        // Continue without warehouse coordinates
      }

      this.logger.log(
        `✅ Location enriched: ${location || 'Unknown'} (${customerAccount})`,
      );

      return locationData;
    } catch (error) {
      this.logger.warn(
        `Failed to enrich project ${projectId} with location: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      // Return empty object to continue sync without location data
      return {};
    }
  }

  /**
   * Extract location name from full address string
   * @param address - Full address string
   * @returns Extracted location or null
   * @private
   */
  private extractLocationFromAddress(address: string): string | null {
    if (!address) return null;

    // Try to extract meaningful location from address
    // Example: "9440 Emaar Square, Building No. 3 Downtown, DUBAI, UAE" -> "Downtown"
    const parts = address.split(',').map((p) => p.trim());

    // Look for parts that contain location keywords or are before city/country
    for (let i = 0; i < parts.length && i < 3; i++) {
      const part = parts[i];
      // Skip numeric addresses and very short parts
      if (part && part.length > 3 && !/^\d+$/.test(part)) {
        // Return the first meaningful part that's not just numbers
        return part;
      }
    }
    return null;
  }

  /**
   * Fetch customer address details from D365 by customer account and data area
   */
  async getCustomerAddress(
    customerAccount: string,
    dataAreaId: string = 'ps',
  ): Promise<CustomerAddressResponseDto> {
    this.logger.log(
      `Fetching address for customer: ${customerAccount}, dataAreaId: ${dataAreaId}`,
    );

    const filter = `CustomerAccount eq '${customerAccount}' and dataAreaId eq '${dataAreaId}'`;
    const select =
      'CustomerAccount,dataAreaId,FullPrimaryAddress,AddressDescription,AddressCity,AddressStreet,AddressCountryRegionId,AddressState,AddressZipCode,AddressLocationId,AddressLatitude,AddressLongitude,DeliveryAddressDescription,DeliveryAddressStreet,DeliveryAddressCity';

    // Log the complete D365 OData URL
    const d365Url = `${process.env.DYNAMICS_BASE_URL}/data/CustomersV3?$filter=${encodeURIComponent(filter)}&$select=${encodeURIComponent(select)}`;
    this.logger.log(`D365 API Call: ${d365Url}`);

    // Query CustomersV3 entity with both customerAccount and dataAreaId filter
    const result = await this.dynamicsService.queryEntity('CustomersV3', {
      $filter: filter,
      $select: select,
    });

    if (!result.value || result.value.length === 0) {
      throw new NotFoundException(
        `Customer address not found for account: ${customerAccount} in dataAreaId: ${dataAreaId}`,
      );
    }

    type D365Customer = {
      CustomerAccount: string;
      dataAreaId: string;
      FullPrimaryAddress?: string;
      AddressDescription?: string;
      AddressCity?: string;
      AddressStreet?: string;
      AddressCountryRegionId?: string;
      AddressState?: string;
      AddressZipCode?: string;
      AddressLocationId?: string;
      AddressLatitude?: number;
      AddressLongitude?: number;
      DeliveryAddressDescription?: string;
      DeliveryAddressStreet?: string;
      DeliveryAddressCity?: string;
    };
    const customer = result.value[0] as D365Customer;

    return {
      customerAccount: customer.CustomerAccount,
      dataAreaId: customer.dataAreaId,
      fullPrimaryAddress: customer.FullPrimaryAddress || '',
      addressDescription: customer.AddressDescription || '',
      city: customer.AddressCity || '',
      street: customer.AddressStreet || '',
      countryRegionId: customer.AddressCountryRegionId || '',
      state: customer.AddressState || '',
      zipCode: customer.AddressZipCode || '',
      addressLocationId: customer.AddressLocationId || '',
      latitude: customer.AddressLatitude ?? undefined,
      longitude: customer.AddressLongitude ?? undefined,
      deliveryAddressDescription: customer.DeliveryAddressDescription || '',
      deliveryAddressStreet: customer.DeliveryAddressStreet || '',
      deliveryAddressCity: customer.DeliveryAddressCity || '',
    };
  }
}
