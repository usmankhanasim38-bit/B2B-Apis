import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto';

/**
 * DTO for filtering and paginating employee records
 */
export class EmployeeFilterDto extends PaginationQueryDto {
  @ApiProperty({
    description:
      'Search employees by employee ID, first name, or last name (partial match)',
    required: false,
    example: 'D365-EMP005',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
