import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { ProjectsService } from './projects.service';
import { QUEUES, ProjectSyncJobData } from './queue/queue.constants';

@Processor(QUEUES.PROJECT_SYNC)
export class ProjectSyncProcessor extends WorkerHost {
  private readonly logger = new Logger(ProjectSyncProcessor.name);

  constructor(private readonly projectsService: ProjectsService) {
    super();
  }

  async process(job: Job<ProjectSyncJobData>): Promise<any> {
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

  onCompleted(job: Job<ProjectSyncJobData>, result: any) {
    this.logger.log(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      `✓ Job ${job.id} completed: Project ${result.d365ProjectId} synced successfully`,
    );
  }

  /**
   * Called when job fails after all retries
   */
  onFailed(job: Job<ProjectSyncJobData>, error: Error) {
    const { projectId, dataAreaId } = job.data;

    this.logger.error(
      `✗ Job ${job.id} failed permanently after ${job.attemptsMade} attempts. ` +
        `Project: ${projectId}, DataArea: ${dataAreaId}. Error: ${error.message}`,
    );

    // You could send alert/notification here
  }

  /**
   * Called when job is active (started processing)
   */
  onActive(job: Job<ProjectSyncJobData>) {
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
