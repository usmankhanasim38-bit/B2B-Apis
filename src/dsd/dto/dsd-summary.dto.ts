import { ApiProperty } from '@nestjs/swagger';

export class DsdByProjectDto {
  @ApiProperty({
    description: 'Project ID',
    example: 'cmlxw5vx00000r685u6iiimkc',
  })
  projectId: string;

  @ApiProperty({
    description: 'Project name',
    example: 'Construction Project A',
  })
  projectName: string;

  @ApiProperty({
    description: 'Total number of DSDs for this project',
    example: 15,
  })
  dsdCount: number;

  @ApiProperty({
    description: 'Number of DSDs in progress',
    example: 3,
  })
  inProgressCount: number;

  @ApiProperty({
    description: 'Number of completed DSDs',
    example: 10,
  })
  completedCount: number;

  @ApiProperty({
    description: 'Number of approved DSDs',
    example: 2,
  })
  approvedCount: number;

  @ApiProperty({
    description: 'List of all DSDs for this project',
    type: 'array',
  })
  dsds: any[];
}

export class DsdByActivityDto {
  @ApiProperty({
    description: 'Activity ID',
    example: 'cmlxw5vx00000r685u6iiimkc',
  })
  activityId: string;

  @ApiProperty({
    description: 'Activity name',
    example: 'Foundation Work',
  })
  activityName: string;

  @ApiProperty({
    description: 'Project ID this activity belongs to',
    example: 'cmlxw5vx00000r685u6iiimkc',
  })
  projectId: string;

  @ApiProperty({
    description: 'Project name',
    example: 'Construction Project A',
  })
  projectName: string;

  @ApiProperty({
    description: 'Total number of DSDs for this activity',
    example: 5,
  })
  dsdCount: number;

  @ApiProperty({
    description: 'Number of DSDs in progress',
    example: 1,
  })
  inProgressCount: number;

  @ApiProperty({
    description: 'Number of completed DSDs',
    example: 3,
  })
  completedCount: number;

  @ApiProperty({
    description: 'Number of approved DSDs',
    example: 1,
  })
  approvedCount: number;

  @ApiProperty({
    description: 'List of all DSDs for this activity',
    type: 'array',
  })
  dsds: any[];
}
