import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class DsdCreatePresignedGetUrlDto {
  @ApiProperty({
    description: 'S3 object key of the image',
    example: 'mobile-uploads/1741200000000-95f37fd2-site-photo.jpg',
  })
  @IsString()
  @IsNotEmpty()
  key: string;
}
