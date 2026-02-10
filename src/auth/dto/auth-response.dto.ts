import { ApiProperty } from '@nestjs/swagger';

export class UserResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  firstName: string;

  @ApiProperty()
  lastName: string;

  @ApiProperty()
  phone: string | null;

  @ApiProperty()
  employeeId: string | null;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  isSuperAdmin: boolean;

  @ApiProperty()
  mustChangePassword: boolean;

  @ApiProperty()
  lastLoginAt: Date | null;

  @ApiProperty()
  roleId: string;

  @ApiProperty()
  createdAt: Date;
}

export class AuthResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty()
  refreshToken: string;

  @ApiProperty({ example: 900, description: 'Token expiry in seconds' })
  expiresIn: number;

  @ApiProperty({ type: UserResponseDto })
  user: UserResponseDto;
}
