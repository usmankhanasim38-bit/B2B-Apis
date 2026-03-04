import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

/**
 * DTO for adding activity progress by Quantity Surveyor
 */
export class AddActivityProgressDto {
  @ApiProperty({
    description: 'Activity ID for which progress is being added',
    example: 'cmlxw5vx00000r685u6iiimkc',
  })
  @IsString()
  @IsNotEmpty()
  activityId: string;

  @ApiProperty({
    description: 'Description of the work completed',
    example: '150m³ of concrete poured',
    required: false,
  })
  @IsString()
  @IsOptional()
  workDoneQuantity?: string;

  @ApiProperty({
    description: 'Any notes or comments regarding the work',
    example: 'Quality check passed, work completed on schedule',
    required: false,
  })
  @IsString()
  @IsOptional()
  comment?: string;

  @ApiProperty({
    description: 'URL of the photo evidence for this progress',
    example: 'https://storage.example.com/photos/progress-123.jpg',
    required: false,
  })
  @IsString()
  @IsOptional()
  photoUrl?: string;
}

/**
 * DTO for activity progress response
 */
export class ActivityProgressResponseDto {
  @ApiProperty({ example: 'cmlxw5vx00000r685u6iiimkc' })
  id: string;

  @ApiProperty({ example: 'cmlxw5vx00000r685u6iiimkc' })
  activityId: string;

  @ApiProperty({ example: '150m³ of concrete poured', required: false })
  workDoneQuantity?: string | null;

  @ApiProperty({
    example: 'Quality check passed, work completed on schedule',
    required: false,
  })
  comment?: string | null;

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
