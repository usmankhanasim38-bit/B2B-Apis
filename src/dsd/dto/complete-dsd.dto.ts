import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsNumber,
  IsArray,
  ValidateNested,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO for employee hours when completing a DSD
 */
export class EmployeeHoursDto {
  @ApiProperty({
    description: 'Employee ID',
    example: 'EMP-001',
  })
  @IsString()
  employeeId: string;

  @ApiProperty({
    description: 'Number of hours worked by the employee',
    example: 8.5,
  })
  @IsNumber()
  @Min(0)
  hoursWorked: number;
}

/**
 * DTO for asset usage hours when completing a DSD
 */
export class AssetHoursDto {
  @ApiProperty({
    description: 'Asset ID',
    example: 'ASSET-001',
    required: false,
  })
  @IsString()
  @IsOptional()
  assetId?: string;

  @ApiProperty({
    description: 'Asset code',
    example: 'EXC-2024-001',
    required: false,
  })
  @IsString()
  @IsOptional()
  assetCode?: string;

  @ApiProperty({
    description: 'Number of hours the asset was used',
    example: 6.0,
  })
  @IsNumber()
  @Min(0)
  hoursUsed: number;
}

/**
 * DTO for completing a Daily Site Diary record
 * Used when foreman ends shift and submits the DSD
 */
export class CompleteDsdDto {
  @ApiProperty({
    description: 'Completed quantity of work',
    example: 150.5,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  @Min(0)
  completedQuantity?: number;

  @ApiProperty({
    description: 'Unit of measurement for completed quantity',
    example: 'm³',
    required: false,
  })
  @IsString()
  @IsOptional()
  unit?: string;

  @ApiProperty({
    description: 'URL of the photo taken after completing work',
    example: 'https://storage.example.com/photos/after-123.jpg',
    required: false,
  })
  @IsString()
  @IsOptional()
  photoafterUrls?: string;

  @ApiProperty({
    description: 'Employee hours worked',
    type: [EmployeeHoursDto],
    required: false,
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EmployeeHoursDto)
  @IsOptional()
  employeeHours?: EmployeeHoursDto[];

  @ApiProperty({
    description: 'Asset usage hours',
    type: [AssetHoursDto],
    required: false,
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AssetHoursDto)
  @IsOptional()
  assetHours?: AssetHoursDto[];

  @ApiProperty({
    description: 'Labor cost for the task',
    example: 5000.0,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  @Min(0)
  laborCost?: number;

  @ApiProperty({
    description: 'Assets cost for the task',
    example: 2500.0,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  @Min(0)
  assetsCost?: number;
}
