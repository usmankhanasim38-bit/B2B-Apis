import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, IsInt, Min, Max } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto';

/**
 * DTO for querying main activities with pagination
 * Allows higher limit (500) for main activities
 */
export class MainActivityQueryDto extends PaginationQueryDto {
  @ApiProperty({
    description: 'Number of items per page',
    minimum: 1,
    maximum: 500,
    default: 500,
    required: false,
    example: 500,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit?: number = 500;
}

/**
 * DTO for querying sub-activities with pagination
 */
export class SubActivityQueryDto extends PaginationQueryDto {}
