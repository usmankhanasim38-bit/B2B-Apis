import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsArray } from 'class-validator';

/**
 * DTO for creating a new Daily Site Diary record
 * Used when foreman starts working on a task
 */
export class CreateDsdDto {
  @ApiProperty({
    description: 'Activity ID this DSD is associated with',
    example: 'cmlxw5vx00000r685u6iiimkc',
  })
  @IsString()
  @IsNotEmpty()
  activityId: string;

  @ApiProperty({
    description: 'URL of the photo taken before starting work',
    example: 'https://storage.example.com/photos/before-123.jpg',
    required: false,
  })
  @IsString()
  @IsOptional()
  photobeforeUrl?: string;

  @ApiProperty({
    description: 'List of employee IDs assigned to this task',
    type: [String],
    example: ['EMP-001', 'EMP-002'],
    required: false,
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  employees?: string[];

  @ApiProperty({
    description: 'List of asset IDs assigned to this task',
    type: [String],
    example: ['ASSET-001', 'ASSET-002'],
    required: false,
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  assets?: string[];
}
