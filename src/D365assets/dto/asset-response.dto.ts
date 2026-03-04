import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for asset response
 */
export class AssetResponseDto {
  @ApiProperty({ example: 'cmlxw5vx00000r685u6iiimkc' })
  id: string;

  @ApiProperty({ example: 'AST001' })
  assetId: string;

  @ApiProperty({ example: 'EQ-2024-001', required: false })
  assetCode?: string | null;

  @ApiProperty({ example: 'Excavator CAT 320', required: false })
  assetName?: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
