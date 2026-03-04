import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

/**
 * DTO for creating an asset
 */
export class CreateAssetDto {
  @ApiProperty({
    description: 'Asset ID from external system (e.g., D365)',
    example: 'AST001',
  })
  @IsString()
  @IsNotEmpty()
  assetId: string;

  @ApiProperty({
    description: 'Asset code or number for reference',
    example: 'EQ-2024-001',
    required: false,
  })
  @IsString()
  @IsOptional()
  assetCode?: string;

  @ApiProperty({
    description: 'Name or description of the asset',
    example: 'Excavator CAT 320',
    required: false,
  })
  @IsString()
  @IsOptional()
  assetName?: string;
}
