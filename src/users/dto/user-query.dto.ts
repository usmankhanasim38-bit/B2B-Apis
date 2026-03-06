import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  IsBoolean,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UserQueryDto {
  /** Search term to filter by email, first name, or last name */
  @IsString()
  @IsOptional()
  @ApiProperty({ required: false })
  search?: string;

  /** Filter by role ID */
  @IsString()
  @IsOptional()
  @ApiProperty({ required: false })
  roleId?: string;

  // Filter by role slug (e.g., 'foreman', 'quantity_surveyor',
  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
    description: 'Filter users by role slug',
    example: 'foreman',
    enum: ['foreman', 'quantity_surveyor', 'project_manager'],
  })
  roleSlug?: string;

  /** Filter by active status */
  @Type(() => Boolean)
  @IsBoolean()
  @IsOptional()
  @ApiProperty({ required: false })
  isActive?: boolean;

  /** Page number for pagination */
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  @ApiProperty({ required: false, default: 1 })
  page?: number = 1;

  /** Number of items per page */
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  @ApiProperty({ required: false, default: 10 })
  limit?: number = 10;
}
