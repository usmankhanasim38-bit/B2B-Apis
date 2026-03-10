import { Controller, Get, Param, Query, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { AssetsService } from './assets.service';
import { AssetResponseDto, AssetFilterDto } from './dto';
import { Public } from '../auth/decorators';
import { PaginatedResponseDto, ApiResponseDto } from '../common/dto';

@ApiTags('Assets')
@Controller('assets')
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Get all assets',
    description:
      'Retrieves a list of all assets in the system with pagination support. Search by asset ID',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Assets retrieved successfully with pagination',
    type: [AssetResponseDto],
  })
  async getAllAssets(
    @Query() filterDto: AssetFilterDto,
  ): Promise<PaginatedResponseDto<AssetResponseDto>> {
    const page = Number(filterDto.page) || 1;
    const limit = Number(filterDto.limit) || 10;

    const { data, total } = await this.assetsService.getAllAssets(
      page,
      limit,
      filterDto.search,
    );

    return new PaginatedResponseDto(
      HttpStatus.OK,
      data.length > 0 ? 'Assets retrieved successfully' : 'No assets found',
      data,
      page,
      limit,
      total,
    );
  }

  @Get('project/:projectId')
  @Public()
  @ApiOperation({
    summary: 'Get available assets by project ID',
    description:
      'Retrieves all assets associated with a specific project, excluding assets already assigned to active/incomplete DSDs (IN_PROGRESS or PENDING_APPROVAL status).',
  })
  @ApiParam({
    name: 'projectId',
    description: 'Project ID (D365 Project ID)',
    example: 'PIE20221006',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Available assets retrieved successfully',
    type: [AssetResponseDto],
  })
  async getAssetsByProjectId(
    @Param('projectId') projectId: string,
    @Query() filterDto: AssetFilterDto,
  ): Promise<PaginatedResponseDto<AssetResponseDto>> {
    const page = Number(filterDto.page) || 1;
    const limit = Number(filterDto.limit) || 10;

    const { data, total } = await this.assetsService.getAssetsByProjectId(
      projectId,
      page,
      limit,
    );

    return new PaginatedResponseDto(
      HttpStatus.OK,
      data.length > 0
        ? `Found ${total} available asset(s) for project ${projectId}`
        : `No available assets found for project ${projectId}`,
      data,
      page,
      limit,
      total,
    );
  }

  @Get(':id')
  @Public()
  @ApiOperation({
    summary: 'Get asset by ID',
    description: 'Retrieves a specific asset by its internal ID.',
  })
  @ApiParam({
    name: 'id',
    description: 'Internal asset ID',
    example: 'cmlxw5vx00000r685u6iiimkc',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Asset retrieved successfully',
    type: AssetResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Asset not found',
  })
  async getAssetById(
    @Param('id') id: string,
  ): Promise<ApiResponseDto<AssetResponseDto>> {
    const asset = await this.assetsService.getAssetById(id);
    return new ApiResponseDto(
      HttpStatus.OK,
      'Asset retrieved successfully',
      asset,
    );
  }
}
