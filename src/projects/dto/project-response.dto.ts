import { ApiProperty } from '@nestjs/swagger';

export class ProjectResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  projectName: string;

  @ApiProperty()
  description: string | null;

  @ApiProperty()
  status: string | null;

  @ApiProperty()
  startDate: Date | null;

  @ApiProperty()
  endDate: Date | null;

  @ApiProperty({ required: false, nullable: true })
  expectedEndDate?: Date | null;

  @ApiProperty()
  d365ProjectId: string | null;

  @ApiProperty()
  projectType: string | null;

  @ApiProperty()
  dataAreaId: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty({ required: false, nullable: true })
  location?: string | null;

  @ApiProperty({ required: false, nullable: true })
  locationCity?: string | null;

  @ApiProperty({ required: false, nullable: true })
  locationFullAddress?: string | null;

  @ApiProperty({ required: false, nullable: true })
  customerAccount?: string | null;

  @ApiProperty({
    required: false,
    nullable: true,
    description:
      'Number of foremen assigned to this project (only for super admin and project manager)',
  })
  foremanCount?: number;

  @ApiProperty({
    required: false,
    nullable: true,
    description:
      'Number of quantity surveyors assigned to this project (only for super admin and project manager)',
  })
  qsCount?: number;

  @ApiProperty({
    required: false,
    nullable: true,
    description:
      'Number of completed DSDs for this project (only for super admin and project manager)',
  })
  completedDsdsCount?: number;
}
