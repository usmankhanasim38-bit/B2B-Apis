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
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { DsdService } from './dsd.service';
import {
  CreateDsdDto,
  CompleteDsdDto,
  ApproveDsdDto,
  DsdFilterDto,
  DsdResponseDto,
} from './dto';
import { Public } from '../auth/decorators';
import { ApiResponseDto } from '../common/dto';

@ApiTags('Daily Site Diary (DSD)')
@Controller('dsd')
export class DsdController {
  constructor(private readonly dsdService: DsdService) {}

  @Post()
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create new DSD record',
    description:
      'Creates a new Daily Site Diary record when foreman starts working. Records start time, location, assigned employees and assets, and before photo.',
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
    @Request() req: { user?: { userId?: string } },
  ): Promise<DsdResponseDto> {
    // For now, we'll use a default user ID. In production, get from JWT token
    const userId = (req.user?.userId as string) || 'default-user-id';
    return this.dsdService.create(createDsdDto, userId);
  }

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Get all DSD records',
    description:
      'Retrieves all Daily Site Diary records with optional filtering by DSD status.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of DSD records retrieved successfully',
  })
  async findAll(
    @Query() filterDto: DsdFilterDto,
  ): Promise<ApiResponseDto<DsdResponseDto[]>> {
    const dsds = await this.dsdService.findAll(filterDto);
    return new ApiResponseDto(
      HttpStatus.OK,
      dsds.length > 0
        ? 'DSD records retrieved successfully'
        : 'No DSD records found',
      dsds,
      dsds.length,
    );
  }

  @Get(':id')
  @Public()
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
  @Public()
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
  @Public()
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
    @Request() req: { user?: { userId?: string } },
  ): Promise<DsdResponseDto> {
    // For now, we'll use a default user ID. In production, get from JWT token
    const userId = (req.user?.userId as string) || 'default-project-manager-id';
    return this.dsdService.approveDsd(id, approveDsdDto, userId);
  }
}
