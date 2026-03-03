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
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiOkResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { ProjectsService } from './projects.service';
import {
  SyncProjectDto,
  ProjectResponseDto,
  JobStatusResponseDto,
  JobListQueryDto,
  CustomerAddressResponseDto,
} from './dto';
import { DynamicsEntityResponseDto, DynamicsQueryDto } from '../dynamics/dto';
import { ActivityTreeNodeDto } from './dto/activity-tree.dto';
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
    description:
      'Retrieve all projects from local database. Supports filtering by location.',
  })
  @ApiQuery({
    name: 'location',
    required: false,
    description:
      'Filter projects by location (e.g., "Downtown Dubai", "Dubai Marina")',
    example: 'Downtown Dubai',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of all projects',
    type: [ProjectResponseDto],
  })
  async findAll(
    @Query('location') location?: string,
  ): Promise<ProjectResponseDto[]> {
    return this.projectsService.findAll(location);
  }

  @Get(':projectId/tasks')
  @Public()
  @ApiOperation({
    summary: 'Get tasks & subtasks for a project (from Dynamics 365)',
    description:
      'Fetches TIProjectPlans from D365 with ProjId filter and supports standard OData options ($top, $skip, $orderby, $count, additional $filter).',
  })
  @ApiOkResponse({
    description: 'Tasks/subtasks fetched successfully from Dynamics 365',
    type: DynamicsEntityResponseDto,
  })
  async getProjectTasks(
    @Param('projectId') projectId: string,
    @Query() query: DynamicsQueryDto,
  ): Promise<DynamicsEntityResponseDto> {
    const result = await this.projectsService.getProjectPlanTasks(
      projectId,
      query,
    );
    return result;
  }

  @Get(':projectId/activity-tree')
  @Public()
  @ApiOperation({
    summary: 'Get local task & subtask hierarchy for a project',
    description:
      'Returns the hierarchical Activity tree from the local database for the given D365 ProjectID after sync.',
  })
  @ApiOkResponse({
    description: 'Activity hierarchy returned successfully',
    type: [ActivityTreeNodeDto],
  })
  async getProjectActivityTree(
    @Param('projectId') projectId: string,
  ): Promise<ActivityTreeNodeDto[]> {
    return this.projectsService.getActivityTreeByD365ProjectId(projectId);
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

  @Get(':projectId/main-activities')
  @Public()
  @ApiOperation({
    summary: 'Get main tasks for a project (local database)',
    description:
      'Fetches only main tasks (outlineLevel = 1) from local activity table for the given projectId.',
  })
  @ApiOkResponse({
    description: 'Main tasks fetched successfully from local database',
    type: [Object],
  })
  async getProjectMainTasks(
    @Param('projectId') projectId: string,
  ): Promise<unknown[]> {
    return this.projectsService.getProjectMainTasks(projectId);
  }

  @Get('main-tasks/:mainTaskId/subactivities')
  @Public()
  @ApiOperation({
    summary: 'Get subtasks for a main task (local database)',
    description:
      'Fetches only subtasks (outlineLevel > 1, parentId = mainTaskId) from local activity table for the given mainTaskId.',
  })
  @ApiOkResponse({
    description: 'Subtasks fetched successfully from local database',
    type: [Object],
  })
  async getProjectSubtasks(
    @Param('mainTaskId') mainTaskId: string,
  ): Promise<unknown[]> {
    return this.projectsService.getProjectSubtasksByMainTaskId(mainTaskId);
  }

  @Get('customer/:customerAccount/address')
  @Public()
  @ApiOperation({
    summary: 'Get customer address from Dynamics 365',
    description:
      'Fetches customer address details by customer account number and data area ID. Returns full address including delivery address if available.',
  })
  @ApiQuery({
    name: 'dataAreaId',
    required: false,
    description: 'Data area ID (company/legal entity)',
    example: 'ps',
  })
  @ApiOkResponse({
    description: 'Customer address retrieved successfully',
    type: CustomerAddressResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Customer address not found',
  })
  async getCustomerAddress(
    @Param('customerAccount') customerAccount: string,
    @Query('dataAreaId') dataAreaId?: string,
  ): Promise<CustomerAddressResponseDto> {
    return this.projectsService.getCustomerAddress(
      customerAccount,
      dataAreaId || 'ps',
    );
  }
}
