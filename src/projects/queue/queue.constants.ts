export const QUEUES = {
  PROJECT_SYNC: 'project-sync',
} as const;

export const QUEUE_JOBS = {
  SYNC_FROM_D365: 'sync-from-d365',
  MANUAL_CREATE: 'manual-create',
} as const;

export interface ProjectSyncJobData {
  projectId: string;
  dataAreaId: string;
  attemptNumber?: number;
}

export interface ManualProjectCreateJobData {
  d365ProjectId: string;
  dataAreaId: string;
  fileWithoutComplexKey?: string; // S3 object key for Excel file without complex activities
  fileWithComplexKey?: string; // S3 object key for Excel file with complex activities
  attemptNumber?: number;
}
