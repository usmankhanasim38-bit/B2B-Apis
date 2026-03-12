import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProjectDto {
  @ApiProperty({
    description: 'Dynamics 365 Project ID',
    example: 'D365-PRJ-001',
  })
  @IsNotEmpty()
  @IsString()
  d365ProjectId: string;

  @ApiProperty({
    description: 'Data area ID (company/legal entity)',
    example: 'ps',
    required: false,
  })
  @IsOptional()
  @IsString()
  dataAreaId?: string;

  @ApiPropertyOptional({
    description: 'S3 object key for Excel file without complex activities',
    example:
      'project_import_files/project_D365-PRJ-001/without_complex/1741200000000_activities.xlsx',
  })
  @IsOptional()
  @IsString()
  fileWithoutComplexKey?: string;

  @ApiPropertyOptional({
    description: 'S3 object key for Excel file with complex activities',
    example:
      'project_import_files/project_D365-PRJ-001/with_complex/1741200000000_complex-activities.xlsx',
  })
  @IsOptional()
  @IsString()
  fileWithComplexKey?: string;
}
