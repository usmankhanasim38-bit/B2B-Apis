import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsEnum } from 'class-validator';
import { DsdStatus } from '../../common/enums';

/**
 * DTO for filtering DSD records
 */
export class DsdFilterDto {
  @ApiProperty({
    description: 'Filter by DSD status',
    enum: DsdStatus,
    required: false,
    example: DsdStatus.IN_PROGRESS,
  })
  @IsOptional()
  @IsEnum(DsdStatus)
  dsdStatus?: DsdStatus;
}
