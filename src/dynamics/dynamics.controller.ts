import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { DynamicsEntityResponseDto, DynamicsQueryDto } from './dto';
import { DynamicsService } from './dynamics.service';

@ApiTags('Dynamics 365')
@Controller('dynamics')
export class DynamicsController {
  constructor(private readonly dynamicsService: DynamicsService) {}

  @Get('entity-list')
  @ApiOperation({
    summary:
      'List all available D365 F&O entities. Use ?search= to filter by name.',
  })
  @ApiOkResponse({
    description: 'List of available entity names',
  })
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

  @Get(':entityName/:recordId')
  @ApiOperation({
    summary: 'Get a single D365 F&O entity record by key',
  })
  @ApiOkResponse({
    description: 'Single entity record returned successfully',
  })
  @ApiNotFoundResponse({
    description: 'Entity record not found',
  })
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
}
