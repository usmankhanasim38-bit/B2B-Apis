import { ApiProperty } from '@nestjs/swagger';

export class ProjectPlanTasksResponseDto {
  @ApiProperty({
    description: 'Dynamics 365 Project ID (ProjId)',
    example: 'PSE20251017',
  })
  projectId: string;

  @ApiProperty({ description: 'Number of records returned' })
  count: number;

  @ApiProperty({
    description:
      'Raw TIProjectPlans rows returned from Dynamics 365 (tasks/subtasks)',
    type: [Object],
  })
  value: Record<string, unknown>[];
}
