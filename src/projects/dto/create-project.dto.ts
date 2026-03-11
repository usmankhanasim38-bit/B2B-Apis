import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateProjectDto {
  @ApiProperty({
    description: 'Project ID (unique identifier)',
    example: 'PRJ-2026-001',
  })
  @IsNotEmpty()
  @IsString()
  projectId: string;

  @ApiProperty({
    description: 'Project name',
    example: 'New Construction Project',
  })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({
    description: 'Project description',
    example: 'This is a new commercial building construction project',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Project location',
    example: 'Downtown Dubai',
    required: false,
  })
  @IsOptional()
  @IsString()
  location?: string;
}
