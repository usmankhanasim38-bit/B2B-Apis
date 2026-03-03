import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { CumulativeProgressService } from './cumulative-progress.service';
import { AddCumulativeProgressDto, CumulativeProgressResponseDto } from './dto';
import { Public } from '../auth/decorators';
import { ApiResponseDto } from '../common/dto';

@ApiTags('Cumulative Progress')
@Controller('cumulative-progress')
export class CumulativeProgressController {
  constructor(
    private readonly cumulativeProgressService: CumulativeProgressService,
  ) {}

  @Post()
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Add cumulative progress adjustment',
    description:
      'Allows Quantity Surveyor to add or adjust cumulative progress for an activity. Records old progress, new progress, reason for change, and optional photo evidence.',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Cumulative progress adjustment added successfully',
    type: CumulativeProgressResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid request data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Activity not found',
  })
  async addCumulativeProgress(
    @Body() dto: AddCumulativeProgressDto,
  ): Promise<CumulativeProgressResponseDto> {
    return this.cumulativeProgressService.addCumulativeProgress(dto);
  }

  @Get('activity/:activityId/history')
  @Public()
  @ApiOperation({
    summary: 'Get cumulative progress history',
    description:
      'Retrieves the adjustment history for cumulative progress of a specific activity. Shows all changes made by Quantity Surveyors in chronological order.',
  })
  @ApiParam({
    name: 'activityId',
    description: 'Activity ID',
    example: 'cmlxw5vx00000r685u6iiimkc',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Cumulative progress history retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Activity not found',
  })
  async getCumulativeProgressHistory(
    @Param('activityId') activityId: string,
  ): Promise<ApiResponseDto<CumulativeProgressResponseDto[]>> {
    const history =
      await this.cumulativeProgressService.getCumulativeProgressHistory(
        activityId,
      );
    return new ApiResponseDto(
      HttpStatus.OK,
      history.length > 0
        ? 'Cumulative progress history retrieved successfully'
        : 'No cumulative progress history found',
      history,
      history.length,
    );
  }
}
