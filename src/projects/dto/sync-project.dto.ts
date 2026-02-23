import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SyncProjectDto {
  @ApiProperty({
    description: 'Dynamics 365 Project ID',
    example: 'PRJ-001',
  })
  @IsNotEmpty()
  @IsString()
  projectId: string;

  @ApiProperty({
    description: 'Data Area ID (Company/Legal Entity in D365)',
    example: 'ps',
    default: 'ps',
    required: false,
  })
  @IsOptional()
  @IsString()
  dataAreaId?: string = 'ps';
}
