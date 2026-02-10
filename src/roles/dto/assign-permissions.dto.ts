import { IsArray, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignPermissionsDto {
  @IsArray()
  @IsString({ each: true })
  @ApiProperty({
    example: ['permission-id-1', 'permission-id-2'],
    description: 'Array of permission IDs to assign to the role',
  })
  permissionIds: string[];
}
