import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateRoleDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'Project Coordinator' })
  name: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'project_coordinator' })
  slug: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, example: 'Coordinates project activities' })
  description?: string;
}
