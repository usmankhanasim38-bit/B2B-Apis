import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  Min,
} from 'class-validator';

/**
 * DTO for adding cumulative progress adjustment by Quantity Surveyor
 */
export class AddCumulativeProgressDto {
  @ApiProperty({
    description: 'Activity ID for which progress is being added',
    example: 'cmlxw5vx00000r685u6iiimkc',
  })
  @IsString()
  @IsNotEmpty()
  activityId: string;

  @ApiProperty({
    description: 'Previous cumulative progress value',
    example: 150.5,
  })
  @IsNumber()
  @Min(0)
  oldProgress: number;

  @ApiProperty({
    description: 'New cumulative progress value',
    example: 200.0,
  })
  @IsNumber()
  @Min(0)
  newProgress: number;

  @ApiProperty({
    description: 'Reason for the adjustment (required if reducing progress)',
    example: 'Quality check revealed measurement error',
    required: false,
  })
  @IsString()
  @IsOptional()
  reason?: string;

  @ApiProperty({
    description: 'URL of the photo evidence for this adjustment',
    example: 'https://storage.example.com/photos/progress-123.jpg',
    required: false,
  })
  @IsString()
  @IsOptional()
  photoUrl?: string;
}

/**
 * DTO for cumulative progress response
 */
export class CumulativeProgressResponseDto {
  @ApiProperty({ example: 'cmlxw5vx00000r685u6iiimkc' })
  id: string;

  @ApiProperty({ example: 'cmlxw5vx00000r685u6iiimkc' })
  activityId: string;

  @ApiProperty({ example: 150.5, required: false })
  oldProgress?: number | null;

  @ApiProperty({ example: 200.0, required: false })
  newProgress?: number | null;

  @ApiProperty({ example: 49.5, description: 'Calculated difference' })
  difference: number;

  @ApiProperty({
    example: 'Quality check revealed measurement error',
    required: false,
  })
  reason?: string | null;

  @ApiProperty({
    example: 'https://storage.example.com/photos/progress-123.jpg',
    required: false,
  })
  photoUrl?: string | null;

  @ApiProperty({ example: true })
  hasPhoto: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
