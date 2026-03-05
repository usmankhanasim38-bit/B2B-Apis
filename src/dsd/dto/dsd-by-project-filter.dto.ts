import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto';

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
}
