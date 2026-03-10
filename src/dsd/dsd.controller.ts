import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  Request,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { DsdService } from './dsd.service';
import {
  CreateDsdDto,
  CompleteDsdDto,
  ApproveDsdDto,
  DsdFilterDto,
  DsdResponseDto,
  DsdByProjectDto,
  DsdByProjectFilterDto,
} from './dto';
import { RequirePermissions } from '../auth/decorators';
import { PaginatedResponseDto, ApiResponseDto } from '../common/dto';
import { PermissionsGuard } from 'src/auth/guards/permissions.guard';
import { UserWithPermissions } from '../casl/casl-ability.factory';

@ApiTags('Daily Site Diary (DSD)')
@Controller('dsd')
@ApiBearerAuth()
@UseGuards(PermissionsGuard)
export class DsdController {
  constructor(private readonly dsdService: DsdService) {}

  @Post()
  @RequirePermissions({ resource: 'dsd', action: 'create' })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create new DSD record',
    description:
      'Creates a new Daily Site Diary record when foreman starts working. Records start time, assigned employees and assets, and before photo.',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'DSD record created successfully',
    type: DsdResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid request data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Activity not found',
  })
  async create(
    @Body() createDsdDto: CreateDsdDto,
    @Request() req: { user?: UserWithPermissions },
  ): Promise<DsdResponseDto> {
    const userId = req.user?.id;
    if (!userId) {
      throw new UnauthorizedException('User ID not found in request');
    }
    return this.dsdService.create(createDsdDto, userId);
  }

  @Get()
  @RequirePermissions({ resource: 'dsd', action: 'read' })
  @ApiOperation({
    summary: 'Get all DSD records',
    description:
      'Retrieves all Daily Site Diary records with optional filtering by DSD ID, activity ID, and status. Supports pagination.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of DSD records retrieved successfully with pagination',
  })
  async findAll(
    @Query() filterDto: DsdFilterDto,
  ): Promise<PaginatedResponseDto<DsdResponseDto>> {
    const { data, total } = await this.dsdService.findAll(filterDto);
    const page = Number(filterDto.page) || 1;
    const limit = Number(filterDto.limit) || 10;

    return new PaginatedResponseDto(
      HttpStatus.OK,
      data.length > 0
        ? 'DSD records retrieved successfully'
        : 'No DSD records found',
      data,
      page,
      limit,
      total,
    );
  }

  @Get('by-project')
  @RequirePermissions({ resource: 'dsd', action: 'read' })
  @ApiOperation({
    summary: 'Get DSDs grouped by project',
    description:
      'Retrieves all DSDs grouped by project, showing how many DSDs each project has with status counts and all DSD details. Supports pagination and filtering by project ID.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description:
      'DSDs grouped by project retrieved successfully with pagination',
    type: [DsdByProjectDto],
  })
  async getDsdsByProject(
    @Query() filterDto: DsdByProjectFilterDto,
  ): Promise<PaginatedResponseDto<DsdByProjectDto>> {
    const { data, total } = await this.dsdService.getDsdsByProject(filterDto);
    const page = Number(filterDto.page ?? 1);
    const limit = Number(filterDto.limit ?? 10);

    return new PaginatedResponseDto(
      HttpStatus.OK,
      data.length > 0
        ? 'DSDs grouped by project retrieved successfully'
        : 'No DSD records found for the specified criteria',
      data,
      page,
      limit,
      total,
    );
  }

  // @Get('by-activity')
  // @RequirePermissions({ resource: 'dsd', action: 'read' })
  // @ApiOperation({
  //   summary: 'Get DSDs grouped by activity',
  //   description:
  //     'Retrieves all DSDs grouped by activity, showing how many DSDs each activity has with status counts and all DSD details.',
  // })
  // @ApiResponse({
  //   status: HttpStatus.OK,
  //   description: 'DSDs grouped by activity retrieved successfully',
  //   type: [DsdByActivityDto],
  // })
  // async getDsdsByActivity(): Promise<ApiResponseDto<DsdByActivityDto[]>> {
  //   const data = await this.dsdService.getDsdsByActivity();
  //   return new ApiResponseDto(
  //     HttpStatus.OK,
  //     'DSDs grouped by activity retrieved successfully',
  //     data,
  //   );
  // }

  @Get(':id')
  @RequirePermissions({ resource: 'dsd', action: 'read' })
  @ApiOperation({
    summary: 'Get DSD record by ID',
    description: 'Retrieves a single Daily Site Diary record by its ID.',
  })
  @ApiParam({
    name: 'id',
    description: 'DSD record ID',
    example: 'cmlxw5vx00000r685u6iiimkc',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'DSD record retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'DSD record not found',
  })
  async findOne(
    @Param('id') id: string,
  ): Promise<ApiResponseDto<DsdResponseDto>> {
    const dsd = await this.dsdService.findOne(id);
    return new ApiResponseDto(
      HttpStatus.OK,
      'DSD record retrieved successfully',
      dsd,
    );
  }

  @Patch(':id/complete')
  @RequirePermissions({ resource: 'dsd', action: 'update' })
  @ApiOperation({
    summary: 'Complete DSD record',
    description:
      'Completes a Daily Site Diary record when foreman ends shift. Records end time, completed quantity, employee hours, asset hours, after photo, and costs.',
  })
  @ApiParam({
    name: 'id',
    description: 'DSD record ID',
    example: 'cmlxw5vx00000r685u6iiimkc',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'DSD record completed successfully',
    type: DsdResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'DSD is already completed or invalid data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'DSD record not found',
  })
  async complete(
    @Param('id') id: string,
    @Body() completeDsdDto: CompleteDsdDto,
  ): Promise<DsdResponseDto> {
    return this.dsdService.complete(id, completeDsdDto);
  }

  @Patch(':id/approve')
  @RequirePermissions({ resource: 'dsd', action: 'approve' })
  @ApiOperation({
    summary: 'Approve or reject DSD record',
    description:
      'Allows Project Manager to approve or reject a completed Daily Site Diary record. DSD must be completed before approval. Includes optional notes from the approver.',
  })
  @ApiParam({
    name: 'id',
    description: 'DSD record ID',
    example: 'cmlxw5vx00000r685u6iiimkc',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'DSD record approved/rejected successfully',
    type: DsdResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description:
      'DSD is not completed yet, or already approved/rejected, or invalid data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'DSD record not found',
  })
  async approveDsd(
    @Param('id') id: string,
    @Body() approveDsdDto: ApproveDsdDto,
    @Request() req: { user?: UserWithPermissions },
  ): Promise<DsdResponseDto> {
    const userId = req.user?.id;
    if (!userId) {
      throw new UnauthorizedException('User ID not found in request');
    }
    return this.dsdService.approveDsd(id, approveDsdDto, userId);
  }
}
