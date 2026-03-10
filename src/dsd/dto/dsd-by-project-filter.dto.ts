import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto';
import { DsdStatus } from '../../common/enums';

/**
 * DTO for filtering and paginating DSDs grouped by project
 */
export class DsdByProjectFilterDto extends PaginationQueryDto {
  @ApiProperty({
    description: 'Filter by specific project ID',
    required: false,
    example: 'cmlxw5vx00000r685u6iiimkc',
  })
  @IsOptional()
  @IsString()
  projectId?: string;

  @ApiProperty({
    description: 'Search by project name (partial match, case-insensitive)',
    required: false,
    example: 'Construction',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({
    description: 'Filter by DSD status',
    enum: DsdStatus,
    required: false,
    example: DsdStatus.IN_PROGRESS,
  })
  @IsOptional()
  @IsEnum(DsdStatus)
  dsdStatus?: DsdStatus;
}
