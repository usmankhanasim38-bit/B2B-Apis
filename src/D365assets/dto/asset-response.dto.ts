import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for asset response
 */
export class AssetResponseDto {
  @ApiProperty({ example: 'cmlxw5vx00000r685u6iiimkc' })
  id: string;

  @ApiProperty({ example: 'M05 079' })
  assetId: string;

  @ApiProperty({ example: 'Plate_Compactor', required: false })
  assetSubTypeId?: string | null;

  @ApiProperty({ example: 'TM-Lease-Z-001823', required: false })
  LeaseNumber?: string | null;

  @ApiProperty({ example: 'AED', required: false })
  currencyCode?: string | null;

  @ApiProperty({ example: 'Hourly', required: false })
  leaseType?: string | null;

  @ApiProperty({ example: 'Yes', required: false })
  fuel?: string | null;

  @ApiProperty({ example: 'IC000012' })
  custAccount: string;

  @ApiProperty({ example: 'PIE20221006' })
  custProjId: string;

  @ApiProperty({ required: false })
  startDate?: Date | null;

  @ApiProperty({ required: false })
  endDate?: Date | null;

  @ApiProperty({ example: 6.66, required: false })
  leaseRate?: number | null;

  @ApiProperty({ example: 'EQ-2024-001', required: false })
  assetCode?: string | null;

  @ApiProperty({ example: 'Excavator CAT 320', required: false })
  assetName?: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
