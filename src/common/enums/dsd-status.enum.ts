/**
 * Enum for Daily Site Diary (DSD) status
 * Tracks the current state of a DSD record
 */
export enum DsdStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export enum ApprovalStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}
