import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';
import { DynamicsEntityResponseDto, DynamicsQueryDto } from './dto';
import { DynamicsService } from './dynamics.service';

@ApiTags('Dynamics 365')
@Controller('dynamics')
@Public()
export class DynamicsController {
  constructor(private readonly dynamicsService: DynamicsService) {}

  @Get('entity-list')
  @ApiOperation({
    summary:
      'List all available D365 F&O entities. Use ?search= to filter by name.',
  })
  @ApiOkResponse({ description: 'List of available entity names' })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Filter entities by name (case-insensitive)',
  })
  async getEntityList(
    @Query('search') search?: string,
  ): Promise<{ name: string; url: string }[]> {
    return this.dynamicsService.getEntityList(search);
  }

  // ==================== Entity-specific endpoints (must be before :entityName) ====================

  @Get('entities/work-done/headers')
  @ApiOperation({
    summary: 'Get Work Done Approved Headers (WDApprovedHeaders)',
  })
  @ApiOkResponse({ type: DynamicsEntityResponseDto })
  async getWorkDoneHeaders(@Query() query: DynamicsQueryDto) {
    return this.dynamicsService.getWorkDoneHeaders(query);
  }

  @Get('entities/work-done/lines')
  @ApiOperation({
    summary: 'Get Work Done Approved Lines (WDApprovedLines)',
  })
  @ApiOkResponse({ type: DynamicsEntityResponseDto })
  async getWorkDoneLines(@Query() query: DynamicsQueryDto) {
    return this.dynamicsService.getWorkDoneLines(query);
  }

  @Get('entities/contract-value/project-contract-lines')
  @ApiOperation({
    summary: 'Get Project Contract Lines (ProjectContractLines)',
  })
  @ApiOkResponse({ type: DynamicsEntityResponseDto })
  async getProjectContractLines(@Query() query: DynamicsQueryDto) {
    return this.dynamicsService.getProjectContractLines(query);
  }

  @Get('entities/contract-value/ti-contract-line-items')
  @ApiOperation({
    summary: 'Get TI Contract Line Items (TIContractLineItemsEntity)',
  })
  @ApiOkResponse({ type: DynamicsEntityResponseDto })
  async getTIContractLineItems(@Query() query: DynamicsQueryDto) {
    return this.dynamicsService.getTIContractLineItems(query);
  }

  @Get('entities/budget/project-budget-lines')
  @ApiOperation({
    summary: 'Get Project Budget Lines (ProjBudgetLines)',
  })
  @ApiOkResponse({ type: DynamicsEntityResponseDto })
  async getProjectBudgetLines(@Query() query: DynamicsQueryDto) {
    return this.dynamicsService.getProjectBudgetLines(query);
  }
  @Get('entities/projects/:projectId')
  @ApiOperation({
    summary: 'Get a single project by ProjectID',
    description:
      'Retrieves complete project object by ProjectID. Optionally specify dataAreaId (defaults to ps).',
  })
  @ApiOkResponse({ description: 'Complete project record' })
  @ApiNotFoundResponse({ description: 'Project not found' })
  async getProjectById(
    @Param('projectId') projectId: string,
    @Query('dataAreaId') dataAreaId?: string,
  ): Promise<Record<string, unknown>> {
    return this.dynamicsService.getProjectById(projectId, dataAreaId);
  }

  @Get('entities/projects')
  @ApiOperation({ summary: 'Get Projects (Projects entity)' })
  @ApiOkResponse({ type: DynamicsEntityResponseDto })
  async getProjects(@Query() query: DynamicsQueryDto) {
    return this.dynamicsService.getProjects(query);
  }

  @Get('entities/employees')
  @ApiOperation({
    summary:
      'Get Employees (Employees entity). Default $top=1000 if not provided.',
  })
  @ApiOkResponse({ type: DynamicsEntityResponseDto })
  async getEmployees(@Query() query: DynamicsQueryDto) {
    return this.dynamicsService.getEmployees(query);
  }

  @Get('entities/assets/:projectId')
  @ApiOperation({
    summary: 'Get Assets (TILeaseTables) for a specific project',
    description:
      'Retrieves asset/lease information from D365 F&O filtered by project ID. DataAreaId is fixed to "tm".',
  })
  @ApiOkResponse({
    type: DynamicsEntityResponseDto,
    description: 'Assets data retrieved successfully',
  })
  async getAssets(
    @Param('projectId') projectId: string,
  ): Promise<DynamicsEntityResponseDto> {
    return this.dynamicsService.getAssets(projectId);
  }

  // ==================== Generic entity endpoints ====================

  @Get(':entityName/:recordId')
  @ApiOperation({
    summary: 'Get a single D365 F&O entity record by key',
  })
  @ApiOkResponse({ description: 'Single entity record' })
  @ApiNotFoundResponse({ description: 'Entity record not found' })
  async getEntityRecord(
    @Param('entityName') entityName: string,
    @Param('recordId') recordId: string,
    @Query('$select') selectFields?: string,
  ): Promise<Record<string, unknown>> {
    return this.dynamicsService.getEntityRecord(
      entityName,
      recordId,
      selectFields,
    );
  }

  @Get(':entityName')
  @ApiOperation({
    summary: 'Query any D365 F&O entity by name with OData query options',
  })
  @ApiOkResponse({
    description: 'Entity records returned successfully',
    type: DynamicsEntityResponseDto,
  })
  async queryEntity(
    @Param('entityName') entityName: string,
    @Query() query: DynamicsQueryDto,
  ): Promise<DynamicsEntityResponseDto> {
    return this.dynamicsService.queryEntity(entityName, query);
  }
}
