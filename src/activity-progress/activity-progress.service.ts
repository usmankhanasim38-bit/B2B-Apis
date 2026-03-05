import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma';
import { AddActivityProgressDto, ActivityProgressResponseDto } from './dto';

@Injectable()
export class ActivityProgressService {
  private readonly logger = new Logger(ActivityProgressService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Add activity progress by Quantity Surveyor
   * @param dto - Activity progress data
   * @returns Created activity progress record
   */
  async addActivityProgress(
    dto: AddActivityProgressDto,
  ): Promise<ActivityProgressResponseDto> {
    this.logger.log(`Adding activity progress for activity: ${dto.activityId}`);

    // Verify that the activity exists
    const activity = await this.prisma.activity.findUnique({
      where: { id: dto.activityId },
    });

    if (!activity) {
      throw new NotFoundException(
        `Activity with ID ${dto.activityId} not found`,
      );
    }

    // Create activity progress record
    const progress = await this.prisma.activityProgress.create({
      data: {
        activityId: dto.activityId,
        workDoneQuantity: dto.workDoneQuantity,
        comment: dto.comment,
        photoUrl: dto.photoUrl,
      },
    });

    this.logger.log(
      `Activity progress added successfully with ID: ${progress.id}`,
    );

    return this.mapToProgressResponseDto(progress);
  }

  /**
   * Get activity progress history for an activity with pagination
   * @param activityId - Activity ID
   * @param paginationDto - Pagination options
   * @returns Paginated list of activity progress records with total count
   */
  async getActivityProgressHistory(
    activityId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: ActivityProgressResponseDto[]; total: number }> {
    this.logger.log(
      `Fetching activity progress history for activity: ${activityId}`,
    );

    // Verify that the activity exists
    const activity = await this.prisma.activity.findUnique({
      where: { id: activityId },
    });

    if (!activity) {
      throw new NotFoundException(`Activity with ID ${activityId} not found`);
    }

    const skip = (page - 1) * limit;

    // Get total count
    const total = await this.prisma.activityProgress.count({
      where: { activityId },
    });

    // Get paginated data
    const progressRecords = await this.prisma.activityProgress.findMany({
      where: { activityId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    const data = progressRecords.map((record) =>
      this.mapToProgressResponseDto(record),
    );

    return { data, total };
  }

  /**
   * Map Prisma progress object to ActivityProgressResponseDto
   * @param progress - Prisma progress object
   * @returns ActivityProgressResponseDto
   */
  private mapToProgressResponseDto(
    progress: Prisma.activityProgressGetPayload<object>,
  ): ActivityProgressResponseDto {
    return {
      id: progress.id,
      activityId: progress.activityId,
      workDoneQuantity: progress.workDoneQuantity,
      comment: progress.comment,
      photoUrl: progress.photoUrl,
      hasPhoto: !!progress.photoUrl,
      createdAt: progress.createdAt,
      updatedAt: progress.updatedAt,
    };
  }
}
