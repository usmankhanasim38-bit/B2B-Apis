export const QUEUES = {
  PROJECT_SYNC: 'project-sync',
} as const;

export const QUEUE_JOBS = {
  SYNC_FROM_D365: 'sync-from-d365',
} as const;

export interface ProjectSyncJobData {
  projectId: string;
  dataAreaId: string;
  attemptNumber?: number;
}
