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
  @ApiProperty({ required: false, example: 'Mozilla/5.0 (iPhone)' })
  deviceInfo?: string;
}
