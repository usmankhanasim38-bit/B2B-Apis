import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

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
}
