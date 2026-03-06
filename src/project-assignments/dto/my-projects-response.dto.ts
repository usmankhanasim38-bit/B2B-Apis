import { ApiProperty } from '@nestjs/swagger';

export class MyProjectsResponseDto {
  @ApiProperty({ example: 'proj-123' })
  id: string;

  @ApiProperty({ example: 'Downtown Mall' })
  projectName: string;

  @ApiProperty({ example: 'P-2025-001', nullable: true })
  d365ProjectId: string | null;

  @ApiProperty({ example: 'Active', nullable: true })
  status: string | null;

  @ApiProperty({ example: 'Downtown Dubai', nullable: true })
  location: string | null;

  @ApiProperty({ example: 25.276987, nullable: true })
  Latitude: number | null;

  @ApiProperty({ example: 55.296249, nullable: true })
  Longitude: number | null;

  @ApiProperty({ example: 'foreman' })
  myRole: string;

  @ApiProperty({ example: '2025-01-15T10:00:00Z' })
  assignedAt: Date;

  @ApiProperty({ example: '2024-03-15T00:00:00Z', nullable: true })
  startDate: Date | null;

  @ApiProperty({ example: '2025-09-30T00:00:00Z', nullable: true })
  expectedEndDate: Date | null;
}
