import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { ActivityProgressService } from './activity-progress.service';
import {
  AddActivityProgressDto,
  ActivityProgressResponseDto,
  ActivityProgressFilterDto,
} from './dto';
import { Public } from '../auth/decorators';
import { PaginatedResponseDto } from '../common/dto';

@ApiTags('Activity Progress')
@Controller('activity-progress')
export class ActivityProgressController {
  constructor(
    private readonly activityProgressService: ActivityProgressService,
  ) {}

  @Post()
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Add activity progress',
    description:
      'Allows Quantity Surveyor to add progress record for an activity. Records work done quantity, comments, and optional photo evidence.',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Activity progress added successfully',
    type: ActivityProgressResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid request data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Activity not found',
  })
  async addActivityProgress(
    @Body() dto: AddActivityProgressDto,
  ): Promise<ActivityProgressResponseDto> {
    return this.activityProgressService.addActivityProgress(dto);
  }

  @Get('activity/:activityId/history')
  @Public()
  @ApiOperation({
    summary: 'Get activity progress history',
    description:
      'Retrieves the progress history for a specific activity with pagination support. Shows all progress records made by Quantity Surveyors in chronological order.',
  })
  @ApiParam({
    name: 'activityId',
    description: 'Activity ID',
    example: 'cmlxw5vx00000r685u6iiimkc',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description:
      'Activity progress history retrieved successfully with pagination',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Activity not found',
  })
  async getActivityProgressHistory(
    @Param('activityId') activityId: string,
    @Query() filterDto: ActivityProgressFilterDto,
  ): Promise<PaginatedResponseDto<ActivityProgressResponseDto>> {
    const page = Number(filterDto.page) || 1;
    const limit = Number(filterDto.limit) || 10;

    const { data, total } =
      await this.activityProgressService.getActivityProgressHistory(
        activityId,
        page,
        limit,
      );

    return new PaginatedResponseDto(
      HttpStatus.OK,
      data.length > 0
        ? 'Activity progress history retrieved successfully'
        : 'No activity progress history found',
      data,
      page,
      limit,
      total,
    );
  }
}
