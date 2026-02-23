import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export enum JobStatus {
  WAITING = 'WAITING',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export class JobStatusResponseDto {
  @ApiProperty({ example: 'cmlxw5vx00000r685u6iiimkc' })
  id: string;

  @ApiProperty({ example: 'sync-P2498-ps-1771773443659' })
  jobId: string;

  @ApiProperty({ example: 'P2498' })
  projectId: string;

  @ApiProperty({ example: 'ps' })
  dataAreaId: string;

  @ApiProperty({ enum: JobStatus, example: 'COMPLETED' })
  status: string;

  @ApiProperty({ example: 100 })
  progress: number;

  @ApiProperty({ example: 1 })
  attempts: number;

  @ApiProperty({ required: false, nullable: true })
  errorMessage?: string | null;

  @ApiProperty({ required: false, nullable: true })
  startedAt?: Date | null;

  @ApiProperty({ required: false, nullable: true })
  completedAt?: Date | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class JobListQueryDto {
  @ApiProperty({ required: false, enum: JobStatus })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  projectId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  dataAreaId?: string;

  @ApiProperty({ required: false, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiProperty({ required: false, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;
}
