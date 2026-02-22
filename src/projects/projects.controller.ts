import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ProjectsService } from './projects.service';
import {
  SyncProjectDto,
  ProjectResponseDto,
  JobStatusResponseDto,
  JobListQueryDto,
} from './dto';
import { Public } from '../auth/decorators';

@ApiTags('Projects')
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post('sync')
  @Public()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Queue project sync from Dynamics 365',
    description:
      'Queues a background job to fetch project data from Dynamics 365. Returns job ID immediately for tracking.',
  })
  @ApiResponse({
    status: HttpStatus.ACCEPTED,
    description: 'Sync job queued successfully. Use job ID to check status.',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized - Invalid or missing JWT token',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid request data',
  })
  async syncProject(@Body() syncProjectDto: SyncProjectDto): Promise<any> {
    return this.projectsService.queueProjectSync(
      syncProjectDto.projectId,
      syncProjectDto.dataAreaId || 'ps',
    );
  }

  @Get('jobs')
  @Public()
  @ApiOperation({
    summary: 'Get all sync jobs',
    description: 'Retrieve all project sync jobs with optional filtering',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of all sync jobs',
    type: [JobStatusResponseDto],
  })
  async getAllJobs(@Query() query: JobListQueryDto): Promise<any> {
    return this.projectsService.getAllJobs(query);
  }

  @Get('job/:jobId')
  @Public()
  @ApiOperation({
    summary: 'Get job status',
    description: 'Check the status of a background sync job by job ID',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Job status retrieved successfully',
    type: JobStatusResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Job not found',
  })
  async getJobStatus(
    @Param('jobId') jobId: string,
  ): Promise<JobStatusResponseDto> {
    return this.projectsService.getJobStatus(jobId);
  }

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Get all projects',
    description: 'Retrieve all projects from local database',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of all projects',
    type: [ProjectResponseDto],
  })
  async findAll(): Promise<ProjectResponseDto[]> {
    return this.projectsService.findAll();
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get project by ID',
    description: 'Retrieve a single project by its local database ID',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Project found',
    type: ProjectResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Project not found',
  })
  async findOne(@Param('id') id: string): Promise<ProjectResponseDto> {
    return this.projectsService.findOne(id);
  }
}
