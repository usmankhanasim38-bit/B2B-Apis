import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../auth/decorators';
import { ApiResponseDto } from '../../common/dto';
import {
  DsdCreatePresignedGetUrlDto,
  DsdCreatePresignedUploadUrlDto,
  DsdPresignedGetUrlResponseDto,
  DsdPresignedUploadUrlResponseDto,
} from './dto';
import { DsdUploadsService } from './uploads.service';

@ApiTags('DSD Uploads')
@Controller('dsd/uploads')
export class DsdUploadsController {
  constructor(private readonly dsdUploadsService: DsdUploadsService) {}

  // TODO: remove pubic access after testing
  @Public()
  @Post('presigned-url')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Generate pre-signed S3 upload URL',
    description:
      'Returns a temporary pre-signed URL and object key for uploading an image directly from React Native to AWS S3 using HTTP PUT.',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Pre-signed upload URL generated successfully',
    type: DsdPresignedUploadUrlResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid request payload',
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'AWS S3 configuration is missing or invalid',
  })
  async generatePresignedUploadUrl(
    @Body() dto: DsdCreatePresignedUploadUrlDto,
  ): Promise<ApiResponseDto<DsdPresignedUploadUrlResponseDto>> {
    const uploadData =
      await this.dsdUploadsService.generatePresignedUploadUrl(dto);

    return new ApiResponseDto(
      HttpStatus.CREATED,
      'Pre-signed upload URL generated successfully',
      uploadData,
    );
  }

  // TODO: remove pubic access after testing
  @Public()
  @Post('presigned-get-url')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Generate pre-signed S3 read URL',
    description:
      'Returns a temporary pre-signed GET URL for viewing an existing image in AWS S3 by object key.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Pre-signed GET URL generated successfully',
    type: DsdPresignedGetUrlResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid request payload',
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'AWS S3 configuration is missing or invalid',
  })
  async generatePresignedGetUrl(
    @Body() dto: DsdCreatePresignedGetUrlDto,
  ): Promise<ApiResponseDto<DsdPresignedGetUrlResponseDto>> {
    const getUrlData =
      await this.dsdUploadsService.generatePresignedGetUrl(dto);

    return new ApiResponseDto(
      HttpStatus.OK,
      'Pre-signed GET URL generated successfully',
      getUrlData,
    );
  }
}
