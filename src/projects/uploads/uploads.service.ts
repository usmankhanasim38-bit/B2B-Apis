import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  ProjectCreatePresignedGetUrlDto,
  ProjectCreatePresignedUploadUrlDto,
  ProjectPresignedGetUrlResponseDto,
  ProjectPresignedUploadUrlResponseDto,
} from './dto';

const S3_MAX_PRESIGNED_URL_EXPIRY_SECONDS = 1800; // 30 minutes

@Injectable()
export class ProjectUploadsService {
  constructor(private readonly configService: ConfigService) {}

  async generatePresignedUploadUrl(
    dto: ProjectCreatePresignedUploadUrlDto,
  ): Promise<ProjectPresignedUploadUrlResponseDto> {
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

    const key = this.buildObjectKey(dto.projectId, dto.fileType, dto.fileName);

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
    dto: ProjectCreatePresignedGetUrlDto,
  ): Promise<ProjectPresignedGetUrlResponseDto> {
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

  /**
   * Download file from S3 and return as buffer
   */
  async downloadFileFromS3(key: string): Promise<Buffer> {
    const region = this.configService.get<string>('aws.region');
    const accessKeyId = this.configService.get<string>('aws.accessKeyId');
    const secretAccessKey = this.configService.get<string>(
      'aws.secretAccessKey',
    );
    const bucket = this.configService.get<string>('aws.s3Bucket');

    if (!region || !accessKeyId || !secretAccessKey || !bucket) {
      throw new InternalServerErrorException(
        'AWS S3 configuration is missing.',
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
      Key: key,
    });

    const response = await s3Client.send(command);
    const stream = response.Body;

    if (!stream) {
      throw new InternalServerErrorException(
        'No file content received from S3',
      );
    }

    // Convert stream to buffer
    const chunks: Buffer[] = [];

    for await (const chunk of stream as any) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      chunks.push(Buffer.from(chunk));
    }

    return Buffer.concat(chunks);
  }

  private buildObjectKey(
    projectId: string,
    fileType: string,
    fileName: string,
  ): string {
    const sanitizedProjectId = projectId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '-');
    const timestamp = Date.now();
    const objectName = `${timestamp}_${sanitizedFileName}`;

    return `project_import_files/project_${sanitizedProjectId}/${fileType}/${objectName}`;
  }
}
