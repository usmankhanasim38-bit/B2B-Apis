import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
  @IsEmail()
  @ApiProperty({ example: 'john.doe@tanseeq.com' })
  email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, {
    message:
      'Password must contain at least 8 characters, one uppercase, one lowercase, one number and one special character',
  })
  @ApiProperty({
    example: 'Password123!',
    description:
      'Must be at least 8 characters with uppercase, lowercase, number and special character',
  })
  password: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'John' })
  firstName: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'Doe' })
  lastName: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, example: '+968 9123 4567' })
  phone?: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'role-id-here' })
  roleId: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, example: 'EMP001' })
  employeeId?: string;
}
