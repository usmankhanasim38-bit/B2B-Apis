import { ApiProperty } from '@nestjs/swagger';

export class UserBasicDto {
  @ApiProperty({ example: 'user-123' })
  id!: string;

  @ApiProperty({ example: 'john.doe@tanseeq.com' })
  email!: string;

  @ApiProperty({ example: 'John' })
  firstName!: string;

  @ApiProperty({ example: 'Doe' })
  lastName!: string;
}

export class ProjectAssignmentResponseDto {
  @ApiProperty({ example: 'assign-123' })
  id!: string;

  @ApiProperty({ example: 'user-123' })
  userId!: string;

  @ApiProperty({ example: 'proj-123' })
  projectId!: string;

  @ApiProperty({ example: 'foreman' })
  role!: string;

  @ApiProperty({ example: '2025-01-15T10:00:00Z' })
  assignedAt!: Date;

  @ApiProperty({ type: UserBasicDto })
  user!: UserBasicDto;
}

export class AssignedUsersGroupedDto {
  @ApiProperty({ type: [ProjectAssignmentResponseDto] })
  project_manager!: ProjectAssignmentResponseDto[];

  @ApiProperty({ type: [ProjectAssignmentResponseDto] })
  foreman!: ProjectAssignmentResponseDto[];

  @ApiProperty({ type: [ProjectAssignmentResponseDto] })
  quantity_surveyor!: ProjectAssignmentResponseDto[];
}
