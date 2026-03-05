import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto';

/**
 * DTO for querying projects with filtering and pagination
 */
export class ProjectQueryDto extends PaginationQueryDto {
  @ApiProperty({
    description: 'Filter projects by location',
    required: false,
    example: 'Dubai',
  })
  @IsOptional()
  @IsString()
  location?: string;
}
