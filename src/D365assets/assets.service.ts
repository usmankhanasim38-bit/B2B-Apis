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
        assetSubTypeId: null,
        custAccount: '',
        custProjId: dto.assetId, // Using assetId as custProjId for manual entry
      },
    });

    this.logger.log(`Asset created successfully with ID: ${asset.id}`);

    return this.mapToAssetResponseDto(asset);
  }

  /**
   * Get all assets with pagination and search
   * @param page - Page number
   * @param limit - Items per page
   * @param search - Optional search term for asset ID, project ID, or lease number
   * @returns Paginated list of assets with total count
   */
  async getAllAssets(
    page: number = 1,
    limit: number = 10,
    search?: string,
  ): Promise<{ data: AssetResponseDto[]; total: number }> {
    this.logger.log('Fetching all assets');

    const skip = (page - 1) * limit;

    // Build where clause for search
    const where: Prisma.assetWhereInput = {};

    // Search by assetId, custProjId, or LeaseNumber (partial match)
    if (search) {
      where.OR = [
        {
          assetId: {
            contains: search,
            mode: 'insensitive' as const,
          },
        },
      ];
    }

    // Get total count with filters
    const total = await this.prisma.asset.count({ where });

    // Get paginated data with filters
    const assets = await this.prisma.asset.findMany({
      where,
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

      assetSubType: asset.assetSubTypeId?.replace(/_/g, ' ') || null,
      LeaseNumber: asset.LeaseNumber,
      currencyCode: asset.currencyCode,
      leaseType: asset.leaseType,
      fuel: asset.fuel,
      custAccount: asset.custAccount,
      custProjId: asset.custProjId,
      startDate: asset.startDate,
      endDate: asset.endDate,
      leaseRate: asset.leaseRate,
      createdAt: asset.createdAt,
      updatedAt: asset.updatedAt,
    };
  }
}
