import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma';
import {
  CreateDsdDto,
  CompleteDsdDto,
  ApproveDsdDto,
  DsdFilterDto,
  DsdResponseDto,
} from './dto';
import { DsdStatus } from '../common/enums';

@Injectable()
export class DsdService {
  private readonly logger = new Logger(DsdService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new DSD record when foreman starts working
   * @param createDsdDto - Data for creating DSD
   * @param userId - ID of the user creating the DSD (foreman)
   * @returns Created DSD record
   */
  async create(
    createDsdDto: CreateDsdDto,
    userId: string,
  ): Promise<DsdResponseDto> {
    this.logger.log(
      `Creating DSD for activity: ${createDsdDto.activityId} by user: ${userId}`,
    );

    // Verify that the activity exists
    const activity = await this.prisma.activity.findUnique({
      where: { id: createDsdDto.activityId },
    });

    if (!activity) {
      throw new NotFoundException(
        `Activity with ID ${createDsdDto.activityId} not found`,
      );
    }

    // Create DSD first
    const dsd = await this.prisma.dsd.create({
      data: {
        activityId: createDsdDto.activityId,
        photobeforeUrl: createDsdDto.photobeforeUrl,
        startTime: new Date(),
        dsdStatus: DsdStatus.IN_PROGRESS,
        submittedById: userId,
      },
    });

    // Create employees if provided
    if (createDsdDto.employees && createDsdDto.employees.length > 0) {
      await this.prisma.dsdEmployeeTimesheet.createMany({
        data: createDsdDto.employees.map((emp) => ({
          dsdId: dsd.id,
          employeeId: emp.employeeId,
        })),
      });
    }

    // Create assets if provided
    if (createDsdDto.assets && createDsdDto.assets.length > 0) {
      await this.prisma.dsdAssetsTimesheet.createMany({
        data: createDsdDto.assets.map((asset) => ({
          dsdId: dsd.id,
          assetId: asset.assetId,
        })),
      });
    }

    this.logger.log(`DSD created successfully with ID: ${dsd.id}`);

    // Fetch employees and assets for response
    const employees = await this.prisma.dsdEmployeeTimesheet.findMany({
      where: { dsdId: dsd.id },
    });
    const assets = await this.prisma.dsdAssetsTimesheet.findMany({
      where: { dsdId: dsd.id },
    });

    return this.mapToDsdResponseDto(dsd, employees, assets);
  }

  /**
   * Get all DSD records with optional filtering
   * @param filterDto - Filter criteria
   * @returns List of DSD records
   */
  async findAll(filterDto: DsdFilterDto): Promise<DsdResponseDto[]> {
    this.logger.log(`Fetching DSDs with filters: ${JSON.stringify(filterDto)}`);

    const where: Prisma.dsdWhereInput = {};

    if (filterDto.dsdStatus) {
      where.dsdStatus = filterDto.dsdStatus;
    }

    const dsds = await this.prisma.dsd.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Manually fetch employees and assets for each DSD
    const results = await Promise.all(
      dsds.map(async (dsd) => {
        const employees = await this.prisma.dsdEmployeeTimesheet.findMany({
          where: { dsdId: dsd.id },
        });
        const assets = await this.prisma.dsdAssetsTimesheet.findMany({
          where: { dsdId: dsd.id },
        });
        return this.mapToDsdResponseDto(dsd, employees, assets);
      }),
    );

    return results;
  }

  /**
   * Get a single DSD record by ID
   * @param id - DSD ID
   * @returns DSD record
   */
  async findOne(id: string): Promise<DsdResponseDto> {
    this.logger.log(`Fetching DSD with ID: ${id}`);

    const dsd = await this.prisma.dsd.findUnique({
      where: { id },
    });

    if (!dsd) {
      throw new NotFoundException(`DSD with ID ${id} not found`);
    }

    // Manually fetch employees and assets
    const employees = await this.prisma.dsdEmployeeTimesheet.findMany({
      where: { dsdId: id },
    });
    const assets = await this.prisma.dsdAssetsTimesheet.findMany({
      where: { dsdId: id },
    });

    return this.mapToDsdResponseDto(dsd, employees, assets);
  }

  /**
   * Complete a DSD record when foreman ends shift
   * @param id - DSD ID
   * @param completeDsdDto - Completion data
   * @returns Updated DSD record
   */
  async complete(
    id: string,
    completeDsdDto: CompleteDsdDto,
  ): Promise<DsdResponseDto> {
    this.logger.log(`Completing DSD with ID: ${id}`);

    // Check if DSD exists and is in progress
    const existingDsd = await this.prisma.dsd.findUnique({
      where: { id },
    });

    if (!existingDsd) {
      throw new NotFoundException(`DSD with ID ${id} not found`);
    }

    if (
      (existingDsd.dsdStatus as DsdStatus) === DsdStatus.PENDING_APPROVAL ||
      (existingDsd.dsdStatus as DsdStatus) === DsdStatus.APPROVED
    ) {
      throw new BadRequestException(
        'DSD is already completed and submitted for approval',
      );
    }

    const endTime = new Date();

    // Update DSD and submit for approval
    await this.prisma.dsd.update({
      where: { id },
      data: {
        endTime,
        completedQuantity: completeDsdDto.completedQuantity,
        photoafterUrl: completeDsdDto.photoafterUrl,
        dsdStatus: DsdStatus.PENDING_APPROVAL,
        submittedAt: new Date(),
      },
    });

    // Update employee hours if provided
    if (
      completeDsdDto.employeeHours &&
      completeDsdDto.employeeHours.length > 0
    ) {
      for (const empHour of completeDsdDto.employeeHours) {
        await this.prisma.dsdEmployeeTimesheet.updateMany({
          where: {
            dsdId: id,
            employeeId: empHour.employeeId,
          },
          data: {
            hoursWorked: empHour.hoursWorked,
          },
        });
      }
    }

    // Update asset hours if provided
    if (completeDsdDto.assetHours && completeDsdDto.assetHours.length > 0) {
      for (const assetHour of completeDsdDto.assetHours) {
        // Update by assetId
        const whereClause: Prisma.dsdAssetsTimesheetWhereInput = { dsdId: id };
        if (assetHour.assetId) {
          whereClause.assetId = assetHour.assetId;
        }

        await this.prisma.dsdAssetsTimesheet.updateMany({
          where: whereClause,
          data: {
            hoursUsed: assetHour.hoursUsed,
          },
        });
      }
    }

    // Fetch updated DSD with all relationships
    const finalDsd = await this.prisma.dsd.findUnique({
      where: { id },
    });

    const employees = await this.prisma.dsdEmployeeTimesheet.findMany({
      where: { dsdId: id },
    });
    const assets = await this.prisma.dsdAssetsTimesheet.findMany({
      where: { dsdId: id },
    });

    this.logger.log(`DSD completed successfully with ID: ${id}`);
    return this.mapToDsdResponseDto(finalDsd!, employees, assets);
  }

  /**
   * Approve or reject a DSD record by Project Manager
   * @param id - DSD ID
   * @param approveDsdDto - Approval data
   * @param userId - ID of the user approving (project manager)
   * @returns Updated DSD record
   */
  async approveDsd(
    id: string,
    approveDsdDto: ApproveDsdDto,
    userId: string,
  ): Promise<DsdResponseDto> {
    this.logger.log(`Approving DSD with ID: ${id}`);

    // Check if DSD exists and is pending approval
    const existingDsd = await this.prisma.dsd.findUnique({
      where: { id },
    });

    if (!existingDsd) {
      throw new NotFoundException(`DSD with ID ${id} not found`);
    }

    if ((existingDsd.dsdStatus as DsdStatus) !== DsdStatus.PENDING_APPROVAL) {
      throw new BadRequestException(
        'DSD must be in PENDING_APPROVAL status before it can be approved',
      );
    }

    // Update DSD with approval information
    const updatedDsd = await this.prisma.dsd.update({
      where: { id },
      data: {
        dsdStatus: DsdStatus.APPROVED,
        approverNotes: approveDsdDto.approverNotes,
        approvedById: userId,
        approvedAt: new Date(),
      },
    });

    // Manually fetch employees and assets
    const employees = await this.prisma.dsdEmployeeTimesheet.findMany({
      where: { dsdId: id },
    });
    const assets = await this.prisma.dsdAssetsTimesheet.findMany({
      where: { dsdId: id },
    });

    this.logger.log(`DSD approved successfully with ID: ${id}`);
    return this.mapToDsdResponseDto(updatedDsd, employees, assets);
  }

  /**
   * Map Prisma DSD object to DsdResponseDto
   * @param dsd - Prisma DSD object
   * @param employees - Array of employee timesheet records
   * @param assets - Array of asset timesheet records
   * @returns DsdResponseDto
   */
  private mapToDsdResponseDto(
    dsd: Prisma.dsdGetPayload<Record<string, never>>,
    employees: Prisma.dsdEmployeeTimesheetGetPayload<Record<string, never>>[],
    assets: Prisma.dsdAssetsTimesheetGetPayload<Record<string, never>>[],
  ): DsdResponseDto {
    return {
      id: dsd.id,
      startTime: dsd.startTime,
      endTime: dsd.endTime,
      completedQuantity: dsd.completedQuantity,
      dsdStatus: dsd.dsdStatus || DsdStatus.IN_PROGRESS,
      submittedById: dsd.submittedById,
      submittedAt: dsd.submittedAt,
      approvedById: dsd.approvedById,
      approvedAt: dsd.approvedAt,
      approverNotes: dsd.approverNotes,
      photobeforeUrl: dsd.photobeforeUrl,
      photoafterUrl: dsd.photoafterUrl,
      activityId: dsd.activityId,
      employees: employees || [],
      assets: assets || [],
      createdAt: dsd.createdAt,
      updatedAt: dsd.updatedAt,
    };
  }
}
