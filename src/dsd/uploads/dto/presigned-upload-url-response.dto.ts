import { ApiProperty } from '@nestjs/swagger';

export class DsdPresignedUploadUrlResponseDto {
  @ApiProperty({
    description: 'S3 object key that should be used for this upload',
    example: 'mobile-uploads/1741200000000-95f37fd2-site-photo.jpg',
  })
  key: string;

  @ApiProperty({
    description: 'Pre-signed URL for direct PUT upload to S3',
    example:
      'https://bucket.s3.ap-south-1.amazonaws.com/mobile-uploads/1741200000000-95f37fd2-site-photo.jpg?...',
  })
  uploadUrl: string;

  @ApiProperty({
    description: 'URL expiration time in seconds',
    example: 604800,
  })
  expiresIn: number;

  @ApiProperty({
    description:
      'Content-Type header that should be used when uploading (recommended but optional)',
    example: 'image/jpeg',
  })
  contentType: string;
}
