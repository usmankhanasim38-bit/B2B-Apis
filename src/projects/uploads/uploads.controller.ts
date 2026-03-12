import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermissions } from '../../auth/decorators';
import { ApiResponseDto } from '../../common/dto';
import {
  ProjectCreatePresignedGetUrlDto,
  ProjectCreatePresignedUploadUrlDto,
  ProjectPresignedGetUrlResponseDto,
  ProjectPresignedUploadUrlResponseDto,
} from './dto';
import { ProjectUploadsService } from './uploads.service';

@ApiTags('Project Uploads')
@Controller('projects/uploads')
@ApiBearerAuth()
export class ProjectUploadsController {
  constructor(private readonly projectUploadsService: ProjectUploadsService) {}

  @Post('presigned-url')
  @RequirePermissions({ resource: 'projects', action: 'create' })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Step 1: Generate pre-signed S3 upload URL for Excel files',
    description:
      'Returns a temporary pre-signed URL for uploading Excel files to S3. Use the returned uploadUrl with HTTP PUT to upload your file. Valid for 30 minutes. Required fields: projectId, fileType (without_complex or with_complex), fileName, and contentType.',
  })
  @ApiBody({
    type: ProjectCreatePresignedUploadUrlDto,
    description: 'Request parameters',
    examples: {
      'Without Complex Activities': {
        value: {
          projectId: 'D365-PRJ-001',
          fileType: 'without_complex',
          fileName: 'activities.xlsx',
          contentType:
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        },
      },
      'With Complex Activities': {
        value: {
          projectId: 'D365-PRJ-001',
          fileType: 'with_complex',
          fileName: 'complex-activities.xlsx',
          contentType:
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Pre-signed upload URL generated successfully',
    type: ProjectPresignedUploadUrlResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid request payload',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized - Invalid or missing JWT token',
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'AWS S3 configuration is missing or invalid',
  })
  async generatePresignedUploadUrl(
    @Body() dto: ProjectCreatePresignedUploadUrlDto,
  ): Promise<ApiResponseDto<ProjectPresignedUploadUrlResponseDto>> {
    const uploadData =
      await this.projectUploadsService.generatePresignedUploadUrl(dto);

    return new ApiResponseDto(
      HttpStatus.CREATED,
      'Pre-signed upload URL generated successfully',
      uploadData,
    );
  }

  @Post('presigned-get-url')
  @RequirePermissions({ resource: 'projects', action: 'read' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Generate pre-signed S3 download URL',
    description:
      'Returns a temporary pre-signed GET URL for downloading an existing Excel file from AWS S3 by object key.',
  })
  @ApiBody({
    type: ProjectCreatePresignedGetUrlDto,
    description: 'Request body with S3 object key',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Pre-signed GET URL generated successfully',
    type: ProjectPresignedGetUrlResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid request payload',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized - Invalid or missing JWT token',
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'AWS S3 configuration is missing or invalid',
  })
  async generatePresignedGetUrl(
    @Body() dto: ProjectCreatePresignedGetUrlDto,
  ): Promise<ApiResponseDto<ProjectPresignedGetUrlResponseDto>> {
    const getUrlData =
      await this.projectUploadsService.generatePresignedGetUrl(dto);

    return new ApiResponseDto(
      HttpStatus.OK,
      'Pre-signed GET URL generated successfully',
      getUrlData,
    );
  }
}
