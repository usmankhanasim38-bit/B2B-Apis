import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma';
import { CreateAssetDto, AssetResponseDto } from './dto';

@Injectable()
export class AssetsService {
  private readonly logger = new Logger(AssetsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new asset
   * @param dto - Asset creation data
   * @returns Created asset
   */
  async createAsset(dto: CreateAssetDto): Promise<AssetResponseDto> {
    this.logger.log(`Creating asset with ID: ${dto.assetId}`);

    const asset = await this.prisma.asset.create({
      data: {
        assetId: dto.assetId,
        assetSubTypeId: dto.assetCode || null,
        custAccount: '',
        custProjId: dto.assetId, // Using assetId as custProjId for manual entry
      },
    });

    this.logger.log(`Asset created successfully with ID: ${asset.id}`);

    return this.mapToAssetResponseDto(asset);
  }

  /**
   * Get all assets with pagination
   * @param page - Page number
   * @param limit - Items per page
   * @returns Paginated list of assets with total count
   */
  async getAllAssets(
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: AssetResponseDto[]; total: number }> {
    this.logger.log('Fetching all assets');

    const skip = (page - 1) * limit;

    // Get total count
    const total = await this.prisma.asset.count();

    // Get paginated data
    const assets = await this.prisma.asset.findMany({
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    const data = assets.map((asset) => this.mapToAssetResponseDto(asset));

    return { data, total };
  }

  /**
   * Get asset by ID
   * @param id - Asset ID
   * @returns Asset details
   */
  async getAssetById(id: string): Promise<AssetResponseDto> {
    this.logger.log(`Fetching asset with ID: ${id}`);

    const asset = await this.prisma.asset.findUnique({
      where: { id },
    });

    if (!asset) {
      throw new NotFoundException(`Asset with ID ${id} not found`);
    }

    return this.mapToAssetResponseDto(asset);
  }

  /**
   * Get assets by project ID (custProjId)
   * @param projectId - Project ID (custProjId)
   * @param page - Page number
   * @param limit - Items per page
   * @returns Paginated list of assets for the project
   */
  async getAssetsByProjectId(
    projectId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: AssetResponseDto[]; total: number }> {
    this.logger.log(`Fetching assets for project: ${projectId}`);

    const skip = (page - 1) * limit;

    // Get total count for this project
    const total = await this.prisma.asset.count({
      where: { custProjId: projectId },
    });

    // Get paginated data for this project
    const assets = await this.prisma.asset.findMany({
      where: { custProjId: projectId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    const data = assets.map((asset) => this.mapToAssetResponseDto(asset));

    this.logger.log(`Found ${total} assets for project ${projectId}`);

    return { data, total };
  }

  /**
   * Map Prisma asset object to AssetResponseDto
   * @param asset - Prisma asset object
   * @returns AssetResponseDto
   */
  private mapToAssetResponseDto(
    asset: Prisma.assetGetPayload<object>,
  ): AssetResponseDto {
    return {
      id: asset.id,
      assetId: asset.assetId,
      assetSubTypeId: asset.assetSubTypeId,
      LeaseNumber: asset.LeaseNumber,
      currencyCode: asset.currencyCode,
      leaseType: asset.leaseType,
      fuel: asset.fuel,
      custAccount: asset.custAccount,
      custProjId: asset.custProjId,
      startDate: asset.startDate,
      endDate: asset.endDate,
      leaseRate: asset.leaseRate,
      assetCode: asset.assetSubTypeId || '',
      assetName: asset.assetSubTypeId || '', // Using assetSubTypeId as name
      createdAt: asset.createdAt,
      updatedAt: asset.updatedAt,
    };
  }
}
