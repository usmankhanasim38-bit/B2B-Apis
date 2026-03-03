import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsEnum } from 'class-validator';
import { ApprovalStatus } from '../../common/enums';

/**
 * DTO for approving or rejecting a DSD record
 * Used by Project Managers
 */
export class ApproveDsdDto {
  @ApiProperty({
    description: 'Approval status',
    enum: ApprovalStatus,
    example: ApprovalStatus.APPROVED,
  })
  @IsEnum(ApprovalStatus)
  @IsNotEmpty()
  approvalStatus: ApprovalStatus;

  @ApiProperty({
    description:
      'Notes from the approver (optional, recommended for rejections)',
    example: 'Approved. Good work completed on time.',
    required: false,
  })
  @IsString()
  @IsOptional()
  approverNotes?: string;
}
