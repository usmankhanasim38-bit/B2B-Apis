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
import { DsdStatus, ApprovalStatus } from '../common/enums';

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

    // Create DSD with employees and assets
    const dsd = await this.prisma.dsd.create({
      data: {
        activityId: createDsdDto.activityId,
        location: createDsdDto.location,
        photobeforeUrls: createDsdDto.photobeforeUrls,
        startTime: new Date(),
        dsdStatus: DsdStatus.IN_PROGRESS,
        approvalStatus: ApprovalStatus.PENDING,
        submittedById: userId,
        employees: {
          create: createDsdDto.employees?.map((emp) => ({
            employeeId: emp.employeeId,
            employeeName: emp.employeeName,
            role: emp.role,
          })),
        },
        assets: {
          create: createDsdDto.assets?.map((asset) => ({
            assetId: asset.assetId,
            assetCode: asset.assetCode,
            assetName: asset.assetName,
          })),
        },
      },
      include: {
        employees: true,
        assets: true,
      },
    });

    this.logger.log(`DSD created successfully with ID: ${dsd.id}`);
    return this.mapToDsdResponseDto(dsd);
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
      include: {
        employees: true,
        assets: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return dsds.map((dsd) => this.mapToDsdResponseDto(dsd));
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
      include: {
        employees: true,
        assets: true,
      },
    });

    if (!dsd) {
      throw new NotFoundException(`DSD with ID ${id} not found`);
    }

    return this.mapToDsdResponseDto(dsd);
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
      include: {
        employees: true,
        assets: true,
      },
    });

    if (!existingDsd) {
      throw new NotFoundException(`DSD with ID ${id} not found`);
    }

    if (existingDsd.dsdStatus === DsdStatus.COMPLETED) {
      throw new BadRequestException('DSD is already completed');
    }

    const endTime = new Date();
    const startTime = existingDsd.startTime || new Date();
    const workingHours =
      (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60); // Convert to hours

    // Calculate total cost
    const totalCost =
      (completeDsdDto.laborCost || 0) + (completeDsdDto.assetsCost || 0);

    // Update DSD
    await this.prisma.dsd.update({
      where: { id },
      data: {
        endTime,
        workingHours,
        completedQuantity: completeDsdDto.completedQuantity,
        unit: completeDsdDto.unit,
        photoafterUrls: completeDsdDto.photoafterUrls,
        laborCost: completeDsdDto.laborCost,
        assetsCost: completeDsdDto.assetsCost,
        totalCost,
        dsdStatus: DsdStatus.COMPLETED,
        submittedAt: new Date(),
      },
      include: {
        employees: true,
        assets: true,
      },
    });

    // Update employee hours if provided
    if (
      completeDsdDto.employeeHours &&
      completeDsdDto.employeeHours.length > 0
    ) {
      for (const empHour of completeDsdDto.employeeHours) {
        await this.prisma.dsdEmployee.updateMany({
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
        // Update by assetId or assetCode
        const whereClause: Prisma.dsdAssetsWhereInput = { dsdId: id };
        if (assetHour.assetId) {
          whereClause.assetId = assetHour.assetId;
        } else if (assetHour.assetCode) {
          whereClause.assetCode = assetHour.assetCode;
        }

        await this.prisma.dsdAssets.updateMany({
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
      include: {
        employees: true,
        assets: true,
      },
    });

    this.logger.log(`DSD completed successfully with ID: ${id}`);
    return this.mapToDsdResponseDto(finalDsd!);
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
    this.logger.log(
      `Approving DSD with ID: ${id} with status: ${approveDsdDto.approvalStatus}`,
    );

    // Check if DSD exists and is completed
    const existingDsd = await this.prisma.dsd.findUnique({
      where: { id },
      include: {
        employees: true,
        assets: true,
      },
    });

    if (!existingDsd) {
      throw new NotFoundException(`DSD with ID ${id} not found`);
    }

    if (existingDsd.dsdStatus !== DsdStatus.COMPLETED) {
      throw new BadRequestException(
        'DSD must be completed before it can be approved',
      );
    }

    if (
      existingDsd.approvalStatus === ApprovalStatus.APPROVED ||
      existingDsd.approvalStatus === ApprovalStatus.REJECTED
    ) {
      throw new BadRequestException(
        `DSD has already been ${existingDsd.approvalStatus.toLowerCase()}`,
      );
    }

    // Update DSD with approval information
    const updatedDsd = await this.prisma.dsd.update({
      where: { id },
      data: {
        approvalStatus: approveDsdDto.approvalStatus,
        approverNotes: approveDsdDto.approverNotes,
        approvedById: userId,
        approvedAt: new Date(),
      },
      include: {
        employees: true,
        assets: true,
      },
    });

    this.logger.log(
      `DSD ${approveDsdDto.approvalStatus.toLowerCase()} successfully with ID: ${id}`,
    );
    return this.mapToDsdResponseDto(updatedDsd);
  }

  /**
   * Map Prisma DSD object to DsdResponseDto
   * @param dsd - Prisma DSD object
   * @returns DsdResponseDto
   */
  private mapToDsdResponseDto(
    dsd: Prisma.dsdGetPayload<{
      include: { employees: true; assets: true };
    }>,
  ): DsdResponseDto {
    return {
      id: dsd.id,
      location: dsd.location,
      startTime: dsd.startTime,
      endTime: dsd.endTime,
      workingHours: dsd.workingHours,
      completedQuantity: dsd.completedQuantity,
      unit: dsd.unit,
      dsdStatus: dsd.dsdStatus || DsdStatus.IN_PROGRESS,
      submittedById: dsd.submittedById,
      submittedAt: dsd.submittedAt,
      laborCost: dsd.laborCost,
      assetsCost: dsd.assetsCost,
      totalCost: dsd.totalCost,
      approvedById: dsd.approvedById,
      approvedAt: dsd.approvedAt,
      approverNotes: dsd.approverNotes,
      approvalStatus: dsd.approvalStatus || ApprovalStatus.PENDING,
      photobeforeUrls: dsd.photobeforeUrls,
      photoafterUrls: dsd.photoafterUrls,
      activityId: dsd.activityId,
      employees: dsd.employees || [],
      assets: dsd.assets || [],
      createdAt: dsd.createdAt,
      updatedAt: dsd.updatedAt,
    };
  }
}
