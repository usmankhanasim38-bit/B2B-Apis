import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO for employee assignment in DSD
 */
export class DsdEmployeeDto {
  @ApiProperty({
    description: 'Employee ID from Dynamics 365 or user profile',
    example: 'EMP-001',
  })
  @IsString()
  @IsNotEmpty()
  employeeId: string;
}

/**
 * DTO for asset assignment in DSD
 */
export class DsdAssetDto {
  @ApiProperty({
    description: 'Asset ID from Dynamics 365 or asset management system',
    example: 'ASSET-001',
    required: false,
  })
  @IsString()
  @IsOptional()
  assetId?: string;
}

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
    description: 'Location where the work is being performed',
    example: 'Downtown Dubai',
    required: false,
  })
  @IsString()
  @IsOptional()
  location?: string;

  @ApiProperty({
    description: 'URL of the photo taken before starting work',
    example: 'https://storage.example.com/photos/before-123.jpg',
    required: false,
  })
  @IsString()
  @IsOptional()
  photobeforeUrl?: string;

  @ApiProperty({
    description: 'List of employees assigned to this task',
    type: [DsdEmployeeDto],
    required: false,
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DsdEmployeeDto)
  @IsOptional()
  employees?: DsdEmployeeDto[];

  @ApiProperty({
    description: 'List of assets assigned to this task',
    type: [DsdAssetDto],
    required: false,
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DsdAssetDto)
  @IsOptional()
  assets?: DsdAssetDto[];
}
