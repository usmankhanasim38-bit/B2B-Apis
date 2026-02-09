export class DynamicsEntityResponseDto {
  /** OData context URL */
  context: string;

  /** Total count of matching records (when $count=true) */
  count?: number;

  /** Array of entity records */
  value: Record<string, unknown>[];
}
