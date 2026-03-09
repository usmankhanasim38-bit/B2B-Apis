/**
 * Enum for Activity status
 * Tracks the current state of an activity (internal app use only, not synced from D365)
 */
export enum ActivityStatus {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}
