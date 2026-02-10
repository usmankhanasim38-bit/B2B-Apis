import { ApiProperty } from '@nestjs/swagger';

export class PermissionResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  resource: string;

  @ApiProperty()
  action: string;

  @ApiProperty()
  description: string | null;

  @ApiProperty()
  category: string;

  @ApiProperty()
  isActive: boolean;
}

export class PermissionsByCategoryDto {
  @ApiProperty()
  category: string;

  @ApiProperty({ type: [PermissionResponseDto] })
  permissions: PermissionResponseDto[];
}
