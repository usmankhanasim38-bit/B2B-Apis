import { ApiProperty } from '@nestjs/swagger';

export class SyncResponseDto {
  @ApiProperty({
    description: 'Job ID for tracking the sync operation',
    example: 'job-123456',
  })
  jobId: string;

  @ApiProperty({
    description: 'Message indicating the job has been queued',
    example: 'Project sync job has been queued successfully',
  })
  message: string;

  @ApiProperty({
    description: 'Dynamics 365 Project ID being synced',
    example: 'PRJ-001',
  })
  projectId: string;

  @ApiProperty({
    description: 'Data Area ID',
    example: 'ps',
  })
  dataAreaId: string;
}
