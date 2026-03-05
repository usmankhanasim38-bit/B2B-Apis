import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @IsEmail()
  @ApiProperty({ example: 'admin@tanseeq.com' })
  email: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'Tanseeq@2024' })
  password: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, example: 'Chrome/144.0.0.0' })
  deviceInfo?: string;
}
