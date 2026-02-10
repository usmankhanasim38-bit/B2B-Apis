import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  IsDateString,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AuditLogQueryDto {
  /** User ID to filter logs */
  @IsString()
  @IsOptional()
  @ApiProperty({ required: false })
  userId?: string;

  /** Action type to filter (e.g., login, user.create) */
  @IsString()
  @IsOptional()
  @ApiProperty({ required: false })
  action?: string;

  /** Resource type to filter */
  @IsString()
  @IsOptional()
  @ApiProperty({ required: false })
  resource?: string;

  /** Filter by date from */
  @IsDateString()
  @IsOptional()
  @ApiProperty({ required: false })
  dateFrom?: string;

  /** Filter by date to */
  @IsDateString()
  @IsOptional()
  @ApiProperty({ required: false })
  dateTo?: string;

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
