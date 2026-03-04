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
}
