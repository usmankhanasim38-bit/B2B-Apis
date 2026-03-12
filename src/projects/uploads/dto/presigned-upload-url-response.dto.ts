import { ApiProperty } from '@nestjs/swagger';

export class ProjectPresignedUploadUrlResponseDto {
  @ApiProperty({
    description: 'S3 object key that should be used for this upload',
    example:
      'project_import_files/project_D365-PRJ-001/without_complex/1741200000000_activities.xlsx',
  })
  key: string;

  @ApiProperty({
    description: 'Pre-signed URL for direct PUT upload to S3',
    example:
      'https://bucket.s3.ap-south-1.amazonaws.com/project_import_files/project_D365-PRJ-001/without_complex/1741200000000_activities.xlsx?...',
  })
  uploadUrl: string;

  @ApiProperty({
    description: 'URL expiration time in seconds',
    example: 1800,
  })
  expiresIn: number;

  @ApiProperty({
    description:
      'Content-Type header that should be used when uploading (recommended but optional)',
    example:
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  contentType: string;
}
