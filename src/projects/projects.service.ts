import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma';
import { DynamicsService } from '../dynamics/dynamics.service';
import {
  QUEUES,
  QUEUE_JOBS,
  ProjectSyncJobData,
} from './queue/queue.constants';
import { DynamicsEntityResponseDto, DynamicsQueryDto } from '../dynamics/dto';
import { ProjectD365Mapper, ActivityD365Mapper } from './mappers';

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly dynamicsService: DynamicsService,
    @InjectQueue(QUEUES.PROJECT_SYNC)
    private readonly projectSyncQueue: Queue<ProjectSyncJobData>,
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
        d365Project as any,
      );
      this.logger.debug(
        `D365 Metadata - ETag: ${metadata.etag}, Fields: ${metadata.syncedFields}`,
      );

      // Step 2: Transform D365 data using mapper

      const mappedData = ProjectD365Mapper.toLocalProject(
        d365Project as any,
        dataAreaId,
      );

      this.logger.log(
        `🔄 Transformed D365 data to local schema for project: ${mappedData.Projectname}`,
      );

      // Step 3: Persist to database (upsert based on D365ProjectId + DataAreaId)
      const existingProject = await this.prisma.project.findFirst({
        where: {
          D365ProjectId: mappedData.D365ProjectId ?? '', // or skip it if null
          DataAreaId: mappedData.DataAreaId,
        },
      });

      const savedProject = existingProject
        ? await this.prisma.project.update({
            where: { id: existingProject.id },
            data: {
              Projectname: mappedData.Projectname,
              description: mappedData.description,
              status: mappedData.status,
              startDate: mappedData.startDate,
              endDate: mappedData.endDate,
              projectType: mappedData.projectType,
              updatedAt: new Date(),
            },
          })
        : await this.prisma.project.create({
            data: mappedData,
          });

      this.logger.log(
        `💾 Project saved to database with ID: ${savedProject.id}`,
      );

      // Step 4: Return comprehensive result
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

  async findAll(): Promise<ProjectResponseDto[]> {
    const projects = await this.prisma.project.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return projects as ProjectResponseDto[];
  }

  async findOne(id: string): Promise<ProjectResponseDto> {
    const project = await this.prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException(`Project with ID ${id} not found`);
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
    // Find local project to link activities
    const localProject = await this.prisma.project.findFirst({
      where: {
        D365ProjectId: projectId,
        DataAreaId: dataAreaId,
      },
    });

    if (!localProject) {
      this.logger.warn(
        `Cannot sync activities: local project not found for D365 project ${projectId} and dataAreaId ${dataAreaId}`,
      );
      return { count: 0 };
    }

    const safeProjectId = projectId.replace(/'/g, "''");
    const odata = await this.dynamicsService.queryEntity('TIProjectPlans', {
      $filter: `ProjId eq '${safeProjectId}'`,
      $top: 10000,
    });

    const rows = odata.value as any[];
    if (!rows.length) {
      this.logger.log(
        `No TIProjectPlans records found for project ${projectId} (dataAreaId=${dataAreaId})`,
      );
      return { count: 0 };
    }

    // First pass: upsert all activities by taskElementId
    const activityClient = (this.prisma as any).activity;
    const activityUpserts = rows.map((row) => {
      const mapped = ActivityD365Mapper.toLocalActivityData(
        row as any,
        localProject.id,
      );
      return activityClient.upsert({
        where: { taskElementId: mapped.taskElementId },
        update: mapped,
        create: mapped,
      });
    });

    const activities = await this.prisma.$transaction(
      activityUpserts as any[],
    );

    // Second pass: wire parentId using taskId / parentTaskId within this project
    const allForProject = (await activityClient.findMany({
      where: { projectId: localProject.id },
    })) as {
      id: string;
      taskId: string | null;
      parentTaskId: string | null;
      parentId: string | null;
    }[];
    const byTaskId = new Map<string, string>();
    for (const act of allForProject) {
      if (act.taskId) byTaskId.set(act.taskId, act.id);
    }

    const parentUpdates: any[] = [];
    for (const act of allForProject) {
      if (!act.parentTaskId) continue;
      const parentId = byTaskId.get(act.parentTaskId);
      if (!parentId || parentId === act.parentId) continue;
      parentUpdates.push(
        activityClient.update({
          where: { id: act.id },
          data: { parentId },
        }),
      );
    }

    if (parentUpdates.length) {
      await this.prisma.$transaction(parentUpdates as any[]);
    }

    this.logger.log(
      `Synced ${activities.length} activities for project ${projectId} (dataAreaId=${dataAreaId})`,
    );

    return { count: activities.length };
  }

  /**
   * Return local activity hierarchy (tasks & subtasks) for a given D365 ProjectID.
   */
  async getActivityTreeByD365ProjectId(projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { D365ProjectId: projectId },
    });

    if (!project) {
      throw new NotFoundException(
        `Local project not found for D365ProjectId ${projectId}`,
      );
    }

    const activityClient = (this.prisma as any).activity;
    const activities = (await activityClient.findMany({
      where: { projectId: project.id },
      orderBy: [{ outlineLevel: 'asc' }, { displaySequence: 'asc' }],
    })) as {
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
    }[];

    const nodeMap = new Map<string, any>();
    const roots: any[] = [];

    for (const act of activities) {
      nodeMap.set(act.id, {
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
      });
    }

    for (const act of activities) {
      const node = nodeMap.get(act.id);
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
}
