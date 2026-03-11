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
  projectId: string;
  name: string;
  description?: string;
  location?: string;
  fileBase64?: string; // Excel file as base64 string (for serialization through Redis)
  attemptNumber?: number;
}
