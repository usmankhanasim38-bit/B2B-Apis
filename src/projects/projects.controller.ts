import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiOkResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { ProjectsService } from './projects.service';
import {
  SyncProjectDto,
  ProjectResponseDto,
  JobStatusResponseDto,
  JobListQueryDto,
  MainActivityQueryDto,
  SubActivityQueryDto,
  ProjectQueryDto,
  CreateProjectDto,
} from './dto';
import { RequirePermissions, CurrentUser } from '../auth/decorators';
import { PaginatedResponseDto } from '../common/dto';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import type { User } from '@prisma/client';

@ApiTags('Projects')
@Controller('projects')
@ApiBearerAuth()
@UseGuards(PermissionsGuard)
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post('sync')
  @RequirePermissions({ resource: 'projects', action: 'create' })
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

  @Post('create')
  @RequirePermissions({ resource: 'projects', action: 'create' })
  @UseInterceptors(FileInterceptor('file'))
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['projectId', 'name'],
      properties: {
        projectId: {
          type: 'string',
          description: 'Project ID (unique identifier)',
          example: 'PRJ-2026-001',
        },
        name: {
          type: 'string',
          description: 'Project name',
          example: 'New Construction Project',
        },
        description: {
          type: 'string',
          description: 'Project description',
          example: 'This is a new commercial building construction project',
        },
        location: {
          type: 'string',
          description: 'Project location',
          example: 'Downtown Dubai',
        },
        file: {
          type: 'string',
          format: 'binary',
          description: 'Excel file containing project tasks and subtasks',
        },
      },
    },
  })
  @ApiOperation({
    summary: 'Create project manually with Excel file',
    description:
      'Queues a background job to create a project manually with activities from Excel file. Returns job ID immediately for tracking.',
  })
  @ApiResponse({
    status: HttpStatus.ACCEPTED,
    description:
      'Project creation job queued successfully. Use job ID to check status.',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized - Invalid or missing JWT token',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid request data',
  })
  async createProject(
    @Body() createProjectDto: CreateProjectDto,
    @UploadedFile() file?: any,
  ): Promise<any> {
    return this.projectsService.queueManualProjectCreation(
      createProjectDto,
      file,
    );
  }

  @Get('jobs')
  @RequirePermissions({ resource: 'projects', action: 'read' })
  @ApiOperation({
    summary: 'Get all sync jobs',
    description:
      'Retrieve all project sync jobs with optional filtering and pagination',
  })
  @ApiOkResponse({
    description: 'List of all sync jobs with pagination',
    type: PaginatedResponseDto,
  })
  async getAllJobs(
    @Query() query: JobListQueryDto,
  ): Promise<PaginatedResponseDto<JobStatusResponseDto>> {
    const { data, total, page, limit } =
      await this.projectsService.getAllJobs(query);
    return new PaginatedResponseDto(
      HttpStatus.OK,
      data.length > 0 ? 'Jobs retrieved successfully' : 'No jobs found',
      data,
      page,
      limit,
      total,
    );
  }

  @Get('job/:jobId')
  @RequirePermissions({ resource: 'projects', action: 'read' })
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
  @RequirePermissions({ resource: 'projects', action: 'read' })
  @ApiOperation({
    summary: 'Get all projects',
    description:
      'Retrieve all projects from local database with pagination. Supports filtering by location. For foreman, QS, and PM roles, only returns their assigned projects. Super admin sees all projects.',
  })
  @ApiOkResponse({
    description: 'List of all projects with pagination',
    type: PaginatedResponseDto,
  })
  async findAll(
    @Query() query: ProjectQueryDto,
    @CurrentUser() currentUser: User,
  ): Promise<PaginatedResponseDto<ProjectResponseDto>> {
    const { data, total, page, limit } = await this.projectsService.findAll(
      query,
      currentUser,
    );
    return new PaginatedResponseDto(
      HttpStatus.OK,
      data.length > 0 ? 'Projects retrieved successfully' : 'No projects found',
      data,
      page,
      limit,
      total,
    );
  }

  // @Get('my-projects')
  // @RequirePermissions({ resource: 'projects', action: 'read' })
  // @ApiOperation({
  //   summary: 'Get my assigned projects',
  //   description:
  //     'Retrieve only projects assigned to the current user with pagination. Works for all roles.',
  // })
  // @ApiOkResponse({
  //   description: 'List of assigned projects with pagination',
  //   type: PaginatedResponseDto,
  // })
  // async getMyProjects(
  //   @Query() query: ProjectQueryDto,
  //   @CurrentUser() currentUser: User,
  // ): Promise<PaginatedResponseDto<ProjectResponseDto>> {
  //   const { data, total, page, limit } =
  //     await this.projectsService.getMyProjects(query, currentUser);
  //   return new PaginatedResponseDto(
  //     HttpStatus.OK,
  //     data.length > 0
  //       ? 'Assigned projects retrieved successfully'
  //       : 'No assigned projects found',
  //     data,
  //     page,
  //     limit,
  //     total,
  //   );
  // }

  @Get(':id')
  @RequirePermissions({ resource: 'projects', action: 'read' })
  @ApiOperation({
    summary: 'Get project by ID',
    description: 'Retrieve a single project by its local database ID',
  })
  @ApiOkResponse({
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

  @Get(':projectId/mainactivities')
  @RequirePermissions({ resource: 'projects', action: 'read' })
  @ApiOperation({
    summary: 'Get main tasks for a project (local database)',
    description:
      'Fetches only main tasks (outlineLevel = 1) from local activity table for the given projectId with pagination.',
  })
  @ApiOkResponse({
    description: 'Main tasks fetched successfully from local database',
    type: PaginatedResponseDto,
  })
  async getProjectMainTasks(
    @Param('projectId') projectId: string,
    @Query() query: MainActivityQueryDto,
  ): Promise<PaginatedResponseDto<unknown>> {
    const { data, total, page, limit } =
      await this.projectsService.getProjectMainTasks(projectId, query);
    return new PaginatedResponseDto(
      HttpStatus.OK,
      data && data.length > 0
        ? 'Main tasks retrieved successfully'
        : 'No main tasks found',
      data || [],
      page,
      limit,
      total,
    );
  }

  @Get('main-tasks/:mainTaskId/subactivities')
  @RequirePermissions({ resource: 'projects', action: 'read' })
  @ApiOperation({
    summary: 'Get subtasks for a main task (local database)',
    description:
      'Fetches only subtasks (outlineLevel > 1, parentId = mainTaskId) from local activity table for the given mainTaskId with pagination.',
  })
  @ApiOkResponse({
    description: 'Subtasks fetched successfully from local database',
    type: PaginatedResponseDto,
  })
  async getProjectSubtasks(
    @Param('mainTaskId') mainTaskId: string,
    @Query() query: SubActivityQueryDto,
  ): Promise<PaginatedResponseDto<unknown>> {
    const { data, total, page, limit } =
      await this.projectsService.getProjectSubtasksByMainTaskId(
        mainTaskId,
        query,
      );
    return new PaginatedResponseDto(
      HttpStatus.OK,
      data && data.length > 0
        ? 'Subtasks retrieved successfully'
        : 'No subtasks found',
      data || [],
      page,
      limit,
      total,
    );
  }

  // @Get('customer/:customerAccount/address')
  // @RequirePermissions({ resource: 'projects', action: 'read' })
  // @ApiOperation({
  //   summary: 'Get customer address from Dynamics 365',
  //   description:
  //     'Fetches customer address details by customer account number and data area ID. Returns full address including delivery address if available.',
  // })
  // @ApiQuery({
  //   name: 'dataAreaId',
  //   required: false,
  //   description: 'Data area ID (company/legal entity)',
  //   example: 'ps',
  // })
  // @ApiOkResponse({
  //   description: 'Customer address retrieved successfully',
  //   type: CustomerAddressResponseDto,
  // })
  // @ApiResponse({
  //   status: HttpStatus.NOT_FOUND,
  //   description: 'Customer address not found',
  // })
  // async getCustomerAddress(
  //   @Param('customerAccount') customerAccount: string,
  //   @Query('dataAreaId') dataAreaId?: string,
  // ): Promise<CustomerAddressResponseDto> {
  //   return this.projectsService.getCustomerAddress(
  //     customerAccount,
  //     dataAreaId || 'ps',
  //   );
  // }
}
