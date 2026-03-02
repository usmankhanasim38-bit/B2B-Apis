import { ApiProperty } from '@nestjs/swagger';

export class ProjectResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  Projectname: string;

  @ApiProperty()
  description: string | null;

  @ApiProperty()
  status: boolean;

  @ApiProperty()
  startDate: Date | null;

  @ApiProperty()
  endDate: Date | null;

  @ApiProperty()
  D365ProjectId: string | null;

  @ApiProperty()
  projectType: string | null;

  @ApiProperty()
  DataAreaId: string | null;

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
