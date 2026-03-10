import { ApiProperty } from '@nestjs/swagger';
import { DsdStatus } from '../../common/enums';

/**
 * DTO for DSD employee response
 */
export class DsdEmployeeResponseDto {
  @ApiProperty({ example: 'cmlxw5vx00000r685u6iiimkc' })
  id: string;

  @ApiProperty({ example: 'EMP-001' })
  employeeId: string;

  @ApiProperty({ example: 'John Doe', required: false })
  employeeName?: string | null;

  @ApiProperty({ example: 8.5, required: false })
  hoursWorked?: number | null;

  @ApiProperty()
  createdAt: Date;
}

/**
 * DTO for DSD asset response
 */
export class DsdAssetResponseDto {
  @ApiProperty({ example: 'cmlxw5vx00000r685u6iiimkc' })
  id: string;

  @ApiProperty({ example: 'ASSET-001', required: false })
  assetId?: string | null;

  @ApiProperty({ example: 'Excavator', required: false })
  assetName?: string | null;

  @ApiProperty({ example: 6.0, required: false })
  hoursUsed?: number | null;

  @ApiProperty()
  createdAt: Date;
}

/**
 * DTO for DSD response
 */
export class DsdResponseDto {
  @ApiProperty({ example: 'cmlxw5vx00000r685u6iiimkc' })
  id: string;

  @ApiProperty({ required: false })
  startTime?: Date | null;

  @ApiProperty({ required: false })
  endTime?: Date | null;

  @ApiProperty({ example: 150.5, required: false })
  completedQuantity?: number | null;

  @ApiProperty({ enum: DsdStatus, example: DsdStatus.IN_PROGRESS })
  dsdStatus: string;

  @ApiProperty({ example: 'user_123', required: false })
  submittedById?: string | null;

  @ApiProperty({ example: 'John Doe', required: false })
  submittedByName?: string | null;

  @ApiProperty({ example: 'EMP-001', required: false })
  submittedByEmployeeId?: string | null;

  @ApiProperty({ required: false })
  submittedAt?: Date | null;

  @ApiProperty({ example: 'user_456', required: false })
  approvedById?: string | null;

  @ApiProperty({ example: 'Jane Smith', required: false })
  approvedByName?: string | null;

  @ApiProperty({ example: 'EMP-002', required: false })
  approvedByEmployeeId?: string | null;

  @ApiProperty({ required: false })
  approvedAt?: Date | null;

  @ApiProperty({ example: 'Good work', required: false })
  approverNotes?: string | null;

  @ApiProperty({
    example: 'https://storage.example.com/before.jpg',
    required: false,
  })
  photobeforeUrl?: string | null;

  @ApiProperty({
    example: 'https://storage.example.com/after.jpg',
    required: false,
  })
  photoafterUrl?: string | null;

  @ApiProperty({ example: 'cmlxw5vx00000r685u6iiimkc' })
  activityId: string;

  @ApiProperty({ example: 'Install electrical wiring', required: false })
  activityName?: string | null;

  @ApiProperty({ example: 'cmlxw5vx00000r685u6iiimkc', required: false })
  projectId?: string | null;

  @ApiProperty({ example: 'PIE20221006', required: false })
  d365ProjectId?: string | null;

  @ApiProperty({ type: [DsdEmployeeResponseDto] })
  employees: DsdEmployeeResponseDto[];

  @ApiProperty({ type: [DsdAssetResponseDto] })
  assets: DsdAssetResponseDto[];

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
