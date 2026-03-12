import { ApiProperty } from '@nestjs/swagger';

export class ProjectPresignedGetUrlResponseDto {
  @ApiProperty({
    description: 'S3 object key',
    example:
      'project_import_files/project_D365-PRJ-001/without_complex/1741200000000_activities.xlsx',
  })
  key: string;

  @ApiProperty({
    description: 'Pre-signed URL for downloading the file from S3',
    example:
      'https://bucket.s3.ap-south-1.amazonaws.com/project_import_files/project_D365-PRJ-001/without_complex/1741200000000_activities.xlsx?...',
  })
  url: string;

  @ApiProperty({
    description: 'URL expiration time in seconds',
    example: 1800,
  })
  expiresIn: number;
}
