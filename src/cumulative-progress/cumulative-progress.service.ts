import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma';
import { AddCumulativeProgressDto, CumulativeProgressResponseDto } from './dto';

@Injectable()
export class CumulativeProgressService {
  private readonly logger = new Logger(CumulativeProgressService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Add cumulative progress adjustment by Quantity Surveyor
   * @param dto - Cumulative progress data
   * @returns Created cumulative progress record
   */
  async addCumulativeProgress(
    dto: AddCumulativeProgressDto,
  ): Promise<CumulativeProgressResponseDto> {
    this.logger.log(
      `Adding cumulative progress for activity: ${dto.activityId}`,
    );

    // Verify that the activity exists
    const activity = await this.prisma.activity.findUnique({
      where: { id: dto.activityId },
    });

    if (!activity) {
      throw new NotFoundException(
        `Activity with ID ${dto.activityId} not found`,
      );
    }

    // Create cumulative progress record
    const progress = await this.prisma.activityCumulativeProgress.create({
      data: {
        activityId: dto.activityId,
        oldProgress: dto.oldProgress,
        newProgress: dto.newProgress,
        reason: dto.reason,
        photoUrl: dto.photoUrl,
      },
    });

    this.logger.log(
      `Cumulative progress added successfully with ID: ${progress.id}`,
    );

    return this.mapToProgressResponseDto(progress);
  }

  /**
   * Get cumulative progress history for an activity
   * @param activityId - Activity ID
   * @returns List of cumulative progress records
   */
  async getCumulativeProgressHistory(
    activityId: string,
  ): Promise<CumulativeProgressResponseDto[]> {
    this.logger.log(
      `Fetching cumulative progress history for activity: ${activityId}`,
    );

    // Verify that the activity exists
    const activity = await this.prisma.activity.findUnique({
      where: { id: activityId },
    });

    if (!activity) {
      throw new NotFoundException(`Activity with ID ${activityId} not found`);
    }

    const progressRecords =
      await this.prisma.activityCumulativeProgress.findMany({
        where: { activityId },
        orderBy: { createdAt: 'desc' },
      });

    return progressRecords.map((record) =>
      this.mapToProgressResponseDto(record),
    );
  }

  /**
   * Map Prisma progress object to CumulativeProgressResponseDto
   * @param progress - Prisma progress object
   * @returns CumulativeProgressResponseDto
   */
  private mapToProgressResponseDto(
    progress: Prisma.activityCumulativeProgressGetPayload<object>,
  ): CumulativeProgressResponseDto {
    const oldProgress = progress.oldProgress || 0;
    const newProgress = progress.newProgress || 0;
    const difference = newProgress - oldProgress;

    return {
      id: progress.id,
      activityId: progress.activityId,
      oldProgress: progress.oldProgress,
      newProgress: progress.newProgress,
      difference,
      reason: progress.reason,
      photoUrl: progress.photoUrl,
      hasPhoto: !!progress.photoUrl,
      createdAt: progress.createdAt,
      updatedAt: progress.updatedAt,
    };
  }
}
