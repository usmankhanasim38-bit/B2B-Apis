import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

/**
 * DTO for approving a DSD record
 * Used by Project Managers
 */
export class ApproveDsdDto {
  @ApiProperty({
    description: 'Notes from the approver',
    example: 'Approved. Good work completed on time.',
    required: false,
  })
  @IsString()
  @IsOptional()
  approverNotes?: string;
}
