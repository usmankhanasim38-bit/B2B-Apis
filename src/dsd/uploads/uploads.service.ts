import { randomUUID } from 'crypto';
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  DsdCreatePresignedGetUrlDto,
  DsdCreatePresignedUploadUrlDto,
  DsdPresignedGetUrlResponseDto,
  DsdPresignedUploadUrlResponseDto,
} from './dto';

const S3_MAX_PRESIGNED_URL_EXPIRY_SECONDS = 900;

@Injectable()
export class DsdUploadsService {
  constructor(private readonly configService: ConfigService) {}

  async generatePresignedUploadUrl(
    dto: DsdCreatePresignedUploadUrlDto,
  ): Promise<DsdPresignedUploadUrlResponseDto> {
    const region = this.configService.get<string>('aws.region');
    const accessKeyId = this.configService.get<string>('aws.accessKeyId');
    const secretAccessKey = this.configService.get<string>(
      'aws.secretAccessKey',
    );
    const bucket = this.configService.get<string>('aws.s3Bucket');
    const expiresIn = S3_MAX_PRESIGNED_URL_EXPIRY_SECONDS;

    if (!region || !accessKeyId || !secretAccessKey || !bucket) {
      throw new InternalServerErrorException(
        'AWS S3 upload configuration is missing. Please set AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and AWS_BUCKET_NAME (or AWS_S3_BUCKET).',
      );
    }

    const key = this.buildObjectKey(dto.fileName, dto.folder);

    const s3Client = new S3Client({
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });

    // Don't specify ContentType in the command to make the presigned URL more flexible
    // The client can send any Content-Type header without getting a 403 error
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn });

    return {
      key,
      uploadUrl,
      expiresIn,
      contentType: dto.contentType, // Return the content type for frontend to use
    };
  }

  async generatePresignedGetUrl(
    dto: DsdCreatePresignedGetUrlDto,
  ): Promise<DsdPresignedGetUrlResponseDto> {
    const region = this.configService.get<string>('aws.region');
    const accessKeyId = this.configService.get<string>('aws.accessKeyId');
    const secretAccessKey = this.configService.get<string>(
      'aws.secretAccessKey',
    );
    const bucket = this.configService.get<string>('aws.s3Bucket');
    const expiresIn = S3_MAX_PRESIGNED_URL_EXPIRY_SECONDS;

    if (!region || !accessKeyId || !secretAccessKey || !bucket) {
      throw new InternalServerErrorException(
        'AWS S3 upload configuration is missing. Please set AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and AWS_BUCKET_NAME (or AWS_S3_BUCKET).',
      );
    }

    const s3Client = new S3Client({
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });

    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: dto.key,
    });

    const url = await getSignedUrl(s3Client, command, { expiresIn });

    return {
      key: dto.key,
      url,
      expiresIn,
    };
  }

  private buildObjectKey(fileName: string, folder?: string): string {
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '-');
    // TODO: fix the filename with project id etc..
    const objectName = `${Date.now()}-${randomUUID().slice(0, 8)}-${sanitizedFileName}`;

    if (!folder) {
      return objectName;
    }

    const normalizedFolder = folder.replace(/^\/+|\/+$/g, '');
    return `${normalizedFolder}/${objectName}`;
  }
}
