import { ApiProperty } from '@nestjs/swagger';

/**
 * Generic API Response wrapper for consistent response structure
 */
export class ApiResponseDto<T> {
  @ApiProperty({
    description: 'HTTP status code',
    example: 200,
  })
  statusCode: number;

  @ApiProperty({
    description: 'Response message',
    example: 'Data retrieved successfully',
  })
  message: string;

  @ApiProperty({
    description: 'Response data',
  })
  data: T;

  @ApiProperty({
    description: 'Total count of items (for list responses)',
    example: 10,
    required: false,
  })
  count?: number;

  constructor(statusCode: number, message: string, data: T, count?: number) {
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
    if (count !== undefined) {
      this.count = count;
    }
  }
}

/**
 * Generic paginated list response
 */
export class PaginatedResponseDto<T> extends ApiResponseDto<T[]> {
  constructor(statusCode: number, message: string, data: T[], count: number) {
    super(statusCode, message, data, count);
  }
}
