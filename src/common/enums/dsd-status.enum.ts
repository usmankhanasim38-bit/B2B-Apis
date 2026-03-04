/**
 * Enum for Daily Site Diary (DSD) status
 * Tracks the current state of a DSD record
 */
export enum DsdStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  APPROVED = 'APPROVED',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
}
