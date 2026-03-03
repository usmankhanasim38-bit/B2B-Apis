import { ApiProperty } from '@nestjs/swagger';
import { DsdStatus, ApprovalStatus } from '../../common/enums';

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

  @ApiProperty({ example: 'Foreman', required: false })
  role?: string | null;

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

  @ApiProperty({ example: 'EXC-2024-001', required: false })
  assetCode?: string | null;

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

  @ApiProperty({ example: 'Downtown Dubai', required: false })
  location?: string | null;

  @ApiProperty({ required: false })
  startTime?: Date | null;

  @ApiProperty({ required: false })
  endTime?: Date | null;

  @ApiProperty({ example: 8.0, required: false })
  workingHours?: number | null;

  @ApiProperty({ example: 150.5, required: false })
  completedQuantity?: number | null;

  @ApiProperty({ example: 'm³', required: false })
  unit?: string | null;

  @ApiProperty({ enum: DsdStatus, example: DsdStatus.IN_PROGRESS })
  dsdStatus: string;

  @ApiProperty({ example: 'user_123', required: false })
  submittedById?: string | null;

  @ApiProperty({ required: false })
  submittedAt?: Date | null;

  @ApiProperty({ example: 5000.0, required: false })
  laborCost?: number | null;

  @ApiProperty({ example: 2500.0, required: false })
  assetsCost?: number | null;

  @ApiProperty({ example: 7500.0, required: false })
  totalCost?: number | null;

  @ApiProperty({ example: 'user_456', required: false })
  approvedById?: string | null;

  @ApiProperty({ required: false })
  approvedAt?: Date | null;

  @ApiProperty({ example: 'Good work', required: false })
  approverNotes?: string | null;

  @ApiProperty({
    enum: ApprovalStatus,
    example: ApprovalStatus.PENDING,
    required: false,
  })
  approvalStatus?: string | null;

  @ApiProperty({
    example: 'https://storage.example.com/before.jpg',
    required: false,
  })
  photobeforeUrls?: string | null;

  @ApiProperty({
    example: 'https://storage.example.com/after.jpg',
    required: false,
  })
  photoafterUrls?: string | null;

  @ApiProperty({ example: 'cmlxw5vx00000r685u6iiimkc' })
  activityId: string;

  @ApiProperty({ type: [DsdEmployeeResponseDto] })
  employees: DsdEmployeeResponseDto[];

  @ApiProperty({ type: [DsdAssetResponseDto] })
  assets: DsdAssetResponseDto[];

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
