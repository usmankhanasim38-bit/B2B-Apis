import { Controller, Get, Param, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { AssetsService } from './assets.service';
import { AssetResponseDto } from './dto';
import { Public } from '../auth/decorators';
import { ApiResponseDto } from '../common/dto';

@ApiTags('Assets')
@Controller('assets')
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Get all assets',
    description: 'Retrieves a list of all assets in the system.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Assets retrieved successfully',
    type: [AssetResponseDto],
  })
  async getAllAssets(): Promise<ApiResponseDto<AssetResponseDto[]>> {
    const assets = await this.assetsService.getAllAssets();
    return new ApiResponseDto(
      HttpStatus.OK,
      assets.length > 0 ? 'Assets retrieved successfully' : 'No assets found',
      assets,
      assets.length,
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
