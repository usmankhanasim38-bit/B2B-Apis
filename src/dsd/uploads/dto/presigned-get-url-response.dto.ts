import { ApiProperty } from '@nestjs/swagger';

export class DsdPresignedGetUrlResponseDto {
  @ApiProperty({
    description: 'S3 object key for requested image',
    example: 'mobile-uploads/1741200000000-95f37fd2-site-photo.jpg',
  })
  key: string;

  @ApiProperty({
    description: 'Pre-signed URL for temporary read access',
    example:
      'https://bucket.s3.ap-south-1.amazonaws.com/mobile-uploads/1741200000000-95f37fd2-site-photo.jpg?...',
  })
  url: string;

  @ApiProperty({
    description: 'URL expiration time in seconds',
    example: 604800,
  })
  expiresIn: number;
}
