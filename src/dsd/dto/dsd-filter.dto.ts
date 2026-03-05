import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsString } from 'class-validator';
import { DsdStatus } from '../../common/enums';
import { PaginationQueryDto } from '../../common/dto';

/**
 * DTO for filtering and paginating DSD records
 */
export class DsdFilterDto extends PaginationQueryDto {
  @ApiProperty({
    description: 'Search by DSD ID (partial match)',
    required: false,
    example: '',
  })
  @IsOptional()
  @IsString()
  dsdId?: string;

  @ApiProperty({
    description: 'Filter by DSD status',
    enum: DsdStatus,
    required: false,
    example: DsdStatus.IN_PROGRESS,
  })
  @IsOptional()
  @IsEnum(DsdStatus)
  dsdStatus?: DsdStatus;

  @ApiProperty({
    description: 'Search by Activity ID',
    required: false,
    example: '',
  })
  @IsOptional()
  @IsString()
  activityId?: string;
}
