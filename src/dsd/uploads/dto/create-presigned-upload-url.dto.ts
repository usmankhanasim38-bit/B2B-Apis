import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class DsdCreatePresignedUploadUrlDto {
  @ApiProperty({
    description: 'Original file name to upload',
    example: 'site-photo.jpg',
  })
  @IsString()
  @IsNotEmpty()
  fileName: string;

  @ApiProperty({
    description: 'MIME type of the file',
    example: 'image/jpeg',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^image\//, {
    message: 'contentType must be an image MIME type (e.g. image/jpeg)',
  })
  contentType: string;

  @ApiPropertyOptional({
    description: 'Optional folder/prefix in S3 bucket',
    example: 'mobile-uploads',
  })
  @IsString()
  @IsOptional()
  folder?: string;
}
