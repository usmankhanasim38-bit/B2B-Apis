import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto';

/**
 * DTO for filtering and paginating asset records
 */
export class AssetFilterDto extends PaginationQueryDto {
  @ApiProperty({
    description:
      'Search assets by asset ID, project ID, or lease number (partial match)',
    required: false,
    example: 'PIE20221006',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
