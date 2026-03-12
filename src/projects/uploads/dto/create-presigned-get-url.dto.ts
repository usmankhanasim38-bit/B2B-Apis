import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ProjectCreatePresignedGetUrlDto {
  @ApiProperty({
    description: 'S3 object key to generate download URL for',
    example:
      'project_import_files/project_D365-PRJ-001/without_complex/1741200000000_activities.xlsx',
  })
  @IsString()
  @IsNotEmpty()
  key: string;
}
