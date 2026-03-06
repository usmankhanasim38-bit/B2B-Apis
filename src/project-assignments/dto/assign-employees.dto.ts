import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';

export class AssignUsersToProjectDto {
  @ApiProperty({
    description: 'Array of user IDs to assign to the project.',
    example: ['cmmez6y4l003kma855mfgwqeqw', 'cmmez6y4l003kma855mfgf4ju'],
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  userIds!: string[];
}
