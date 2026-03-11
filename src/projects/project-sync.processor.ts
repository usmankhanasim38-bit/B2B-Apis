import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { ProjectsService } from './projects.service';
import {
  QUEUES,
  QUEUE_JOBS,
  ProjectSyncJobData,
  ManualProjectCreateJobData,
} from './queue/queue.constants';
import { parseExcelActivities } from './utils/excel-parser.util';

@Processor(QUEUES.PROJECT_SYNC)
export class ProjectSyncProcessor extends WorkerHost {
  private readonly logger = new Logger(ProjectSyncProcessor.name);

  constructor(private readonly projectsService: ProjectsService) {
    super();
  }

  async process(
    job: Job<ProjectSyncJobData | ManualProjectCreateJobData>,
  ): Promise<any> {
    // Check job type and route to appropriate handler
    if (job.name === QUEUE_JOBS.MANUAL_CREATE) {
      return this.processManualCreate(job as Job<ManualProjectCreateJobData>);
    } else if (job.name === QUEUE_JOBS.SYNC_FROM_D365) {
      return this.processSyncFromD365(job as Job<ProjectSyncJobData>);
    }

    throw new Error(`Unknown job type: ${job.name}`);
  }

  /**
   * Process manual project creation job
   */
  async processManualCreate(
    job: Job<ManualProjectCreateJobData>,
  ): Promise<any> {
    const {
      projectId,
      name,
      description,
      location,
      fileBase64,
      attemptNumber,
    } = job.data;

    // Convert base64 back to Buffer if file was provided
    const fileBuffer = fileBase64 ? Buffer.from(fileBase64, 'base64') : null;

    this.logger.log(
      `Processing manual creation job ${job.id}: ${job.name} for project ${projectId} (attempt ${attemptNumber || 1})${fileBuffer ? ' with Excel file' : ''}`,
    );

    // Update job status to ACTIVE in database
    await this.projectsService.updateJobStatus(job.id as string, 'ACTIVE', {
      startedAt: new Date(),
      attempts: attemptNumber || 1,
    });

    try {
      const startTime = Date.now();

      // Step 1: Create project manually (no D365 sync)
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const projectResult = await this.projectsService.createProjectManually(
        projectId,
        name,
        description,
        location,
      );

      // Mark project creation as 33% complete
      await job.updateProgress(33);
      await this.projectsService.updateJobStatus(job.id as string, 'ACTIVE', {
        progress: 33,
      });

      let activitiesResult: {
        count: number;
        created: number;
        errors: string[];
      } = { count: 0, created: 0, errors: [] };

      // Step 2: Parse Excel and create activities if file provided
      if (fileBuffer) {
        this.logger.log(`Parsing Excel file for project ${projectId}`);

        try {
          // Parse Excel file
          const parseResult = await parseExcelActivities(fileBuffer);

          this.logger.log(
            `Parsed ${parseResult.parsedRows} activities from Excel (${parseResult.totalRows} total rows)`,
          );

          if (parseResult.errors.length > 0) {
            this.logger.warn(
              `Excel parsing had ${parseResult.errors.length} errors: ${parseResult.errors.join(', ')}`,
            );
          }

          // Mark Excel parsing as 66% complete
          await job.updateProgress(66);
          await this.projectsService.updateJobStatus(
            job.id as string,
            'ACTIVE',
            {
              progress: 66,
            },
          );

          // Step 3: Create activities in database
          if (parseResult.activities.length > 0) {
            activitiesResult =
              await this.projectsService.createActivitiesFromExcel(
                // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
                projectResult.databaseId,
                parseResult.activities,
              );

            this.logger.log(
              `Created ${activitiesResult.created}/${activitiesResult.count} activities`,
            );
          }
        } catch (excelError) {
          this.logger.error(
            `Failed to process Excel file for project ${projectId}:`,
            excelError instanceof Error ? excelError.stack : String(excelError),
          );
          // Continue even if Excel processing fails - project is still created
          activitiesResult.errors.push(
            excelError instanceof Error
              ? excelError.message
              : String(excelError),
          );
        }
      }

      const duration = Date.now() - startTime;

      this.logger.log(
        `Job ${job.id} completed successfully in ${duration}ms. Project: ${projectId} created manually with ${activitiesResult.created} activities`,
      );

      // Update job progress to 100%
      await job.updateProgress(100);

      // Update job status to COMPLETED in database
      await this.projectsService.updateJobStatus(
        job.id as string,
        'COMPLETED',
        {
          progress: 100,
          completedAt: new Date(),
        },
      );

      return {
        success: true,
        projectId,
        duration,
        completedAt: new Date().toISOString(),
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        project: projectResult,
        activities: activitiesResult,
      };
    } catch (error) {
      this.logger.error(
        `Job ${job.id} failed for manual creation of project ${projectId}:`,
        error instanceof Error ? error.stack : String(error),
      );

      // Update job status to FAILED in database
      await this.projectsService.updateJobStatus(job.id as string, 'FAILED', {
        errorMessage: error instanceof Error ? error.message : String(error),
        attempts: attemptNumber || 1,
      });

      // Re-throw error so BullMQ can handle retry logic
      throw error;
    }
  }

  /**
   * Process D365 sync job
   */
  async processSyncFromD365(job: Job<ProjectSyncJobData>): Promise<any> {
    const { projectId, dataAreaId, attemptNumber } = job.data;

    this.logger.log(
      `Processing job ${job.id}: ${job.name} for project ${projectId} (attempt ${attemptNumber || 1})`,
    );

    // Update job status to ACTIVE in database
    await this.projectsService.updateJobStatus(job.id as string, 'ACTIVE', {
      startedAt: new Date(),
      attempts: attemptNumber || 1,
    });

    try {
      const startTime = Date.now();

      // Step 1: Sync project header from Dynamics 365
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const projectResult = await this.projectsService.syncProjectFromD365(
        projectId,
        dataAreaId,
      );

      // Mark project portion as 33% complete
      await job.updateProgress(33);
      await this.projectsService.updateJobStatus(job.id as string, 'ACTIVE', {
        progress: 33,
      });

      // Step 2: Sync project activities (tasks & subtasks) from TIProjectPlans
      const activitiesResult =
        await this.projectsService.syncProjectActivitiesFromD365(
          projectId,
          dataAreaId,
        );

      // Mark activities portion as 66% complete
      await job.updateProgress(66);
      await this.projectsService.updateJobStatus(job.id as string, 'ACTIVE', {
        progress: 66,
      });

      // Step 3: Sync project assets (leases) from TILeaseTables
      const assetsResult = await this.projectsService.syncProjectAssetsFromD365(
        projectId,
        dataAreaId,
      );

      const duration = Date.now() - startTime;

      this.logger.log(
        `Job ${job.id} completed successfully in ${duration}ms. Project: ${projectId}, activities: ${activitiesResult.count}, assets: ${assetsResult.count}`,
      );

      // Update job progress to 100%
      await job.updateProgress(100);

      // Update job status to COMPLETED in database
      await this.projectsService.updateJobStatus(
        job.id as string,
        'COMPLETED',
        {
          progress: 100,
          completedAt: new Date(),
        },
      );

      return {
        success: true,
        d365ProjectId: projectId,
        dataAreaId,
        duration,
        completedAt: new Date().toISOString(),
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        project: projectResult,
        activities: activitiesResult,
        assets: assetsResult,
      };
    } catch (error) {
      this.logger.error(
        `Job ${job.id} failed for project ${projectId}:`,
        error instanceof Error ? error.stack : String(error),
      );

      // Update job status to FAILED in database
      await this.projectsService.updateJobStatus(job.id as string, 'FAILED', {
        errorMessage: error instanceof Error ? error.message : String(error),
        attempts: attemptNumber || 1,
      });

      // Re-throw error so BullMQ can handle retry logic
      throw error;
    }
  }

  /**
   * Called when job completes successfully
   */

  onCompleted(
    job: Job<ProjectSyncJobData | ManualProjectCreateJobData>,
    result: any,
  ) {
    this.logger.log(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      `✓ Job ${job.id} completed: Project ${result.projectId || result.d365ProjectId} processed successfully`,
    );
  }

  /**
   * Called when job fails after all retries
   */
  onFailed(
    job: Job<ProjectSyncJobData | ManualProjectCreateJobData>,
    error: Error,
  ) {
    const { projectId } = job.data;
    const dataAreaId =
      'dataAreaId' in job.data ? job.data.dataAreaId : 'manual';

    this.logger.error(
      `✗ Job ${job.id} failed permanently after ${job.attemptsMade} attempts. ` +
        `Project: ${projectId}, DataArea: ${dataAreaId}. Error: ${error.message}`,
    );

    // You could send alert/notification here
  }

  /**
   * Called when job is active (started processing)
   */
  onActive(job: Job<ProjectSyncJobData | ManualProjectCreateJobData>) {
    this.logger.debug(
      `⚙ Job ${job.id} is now active. Processing project: ${job.data.projectId}`,
    );
  }

  /**
   * Called when job is waiting to be processed
   */
  onWaiting(jobId: string) {
    this.logger.debug(`⏳ Job ${jobId} is waiting in queue`);
  }
}
