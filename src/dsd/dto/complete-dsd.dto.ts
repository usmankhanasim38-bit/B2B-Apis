import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, IsObject, Min } from 'class-validator';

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
    description: 'URL of the photo taken after completing work',
    example: 'https://storage.example.com/photos/after-123.jpg',
    required: false,
  })
  @IsString()
  @IsOptional()
  photoafterUrl?: string;

  @ApiProperty({
    description: 'Employee hours worked as a map of employeeId to hours',
    example: { cmmcbbh18001trr85pipe34it: 8.5, cmmcbbh18001trr85pipe3456: 7.0 },
    required: false,
  })
  @IsObject()
  @IsOptional()
  employeeHours?: Record<string, number>;

  @ApiProperty({
    description: 'Asset usage hours as a map of assetId to hours',
    example: { cmmcbbh18001trr85pipe34it: 6.0, cmmcbbh18001trr85pipe456: 5.5 },
    required: false,
  })
  @IsObject()
  @IsOptional()
  assetHours?: Record<string, number>;
}
