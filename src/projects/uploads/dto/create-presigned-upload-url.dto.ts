import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches, IsEnum } from 'class-validator';

export enum FileType {
  WITHOUT_COMPLEX = 'without_complex',
  WITH_COMPLEX = 'with_complex',
}

export class ProjectCreatePresignedUploadUrlDto {
  @ApiProperty({
    description: 'Project ID for organizing files',
    example: 'D365-PRJ-001',
  })
  @IsString()
  @IsNotEmpty()
  projectId: string;

  @ApiProperty({
    description: 'Type of Excel file being uploaded',
    enum: FileType,
    example: FileType.WITHOUT_COMPLEX,
  })
  @IsEnum(FileType)
  @IsNotEmpty()
  fileType: FileType;

  @ApiProperty({
    description: 'Original Excel file name to upload',
    example: 'project-activities.xlsx',
  })
  @IsString()
  @IsNotEmpty()
  fileName: string;

  @ApiProperty({
    description: 'MIME type of the Excel file',
    example:
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(
    /^application\/(vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet|vnd\.ms-excel)$/,
    {
      message:
        'contentType must be an Excel MIME type (e.g. application/vnd.openxmlformats-officedocument.spreadsheetml.sheet)',
    },
  )
  contentType: string;
}
