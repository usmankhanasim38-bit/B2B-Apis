import {
  Injectable,
  Logger,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma';
import { CreateEmployeeDto, EmployeeResponseDto } from './dto';

@Injectable()
export class EmployeesService {
  private readonly logger = new Logger(EmployeesService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new employee
   * @param dto - Employee creation data
   * @returns Created employee
   */
  async createEmployee(dto: CreateEmployeeDto): Promise<EmployeeResponseDto> {
    this.logger.log(`Creating employee with ID: ${dto.employeeId}`);

    // Check if employee with the same employeeId already exists
    const existingEmployee = await this.prisma.employee.findUnique({
      where: { employeeId: dto.employeeId },
    });

    if (existingEmployee) {
      throw new ConflictException(
        `Employee with ID ${dto.employeeId} already exists`,
      );
    }

    const employee = await this.prisma.employee.create({
      data: {
        employeeId: dto.employeeId,
        firstName: dto.firstName,
        lastName: dto.lastName,
      },
    });

    this.logger.log(`Employee created successfully with ID: ${employee.id}`);

    return this.mapToEmployeeResponseDto(employee);
  }

  /**
   * Get all employees with pagination and search
   * @param page - Page number
   * @param limit - Items per page
   * @param search - Optional search term for employee ID, first name, or last name
   * @returns Paginated list of employees with total count
   */
  async getAllEmployees(
    page: number = 1,
    limit: number = 10,
    search?: string,
  ): Promise<{ data: EmployeeResponseDto[]; total: number }> {
    this.logger.log('Fetching all employees');

    const skip = (page - 1) * limit;

    // Build where clause for search
    const where: Prisma.employeeWhereInput = {};

    // Search by employeeId, firstName, or lastName (partial match)
    if (search) {
      where.OR = [
        {
          employeeId: {
            contains: search,
            mode: 'insensitive' as const,
          },
        },
        {
          firstName: {
            contains: search,
            mode: 'insensitive' as const,
          },
        },
        {
          lastName: {
            contains: search,
            mode: 'insensitive' as const,
          },
        },
      ];
    }

    // Get total count with filters
    const total = await this.prisma.employee.count({ where });

    // Get paginated data with filters
    const employees = await this.prisma.employee.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    const data = employees.map((employee) =>
      this.mapToEmployeeResponseDto(employee),
    );

    return { data, total };
  }

  /**
   * Get employee by ID
   * @param id - Employee ID
   * @returns Employee details
   */
  async getEmployeeById(id: string): Promise<EmployeeResponseDto> {
    this.logger.log(`Fetching employee with ID: ${id}`);

    const employee = await this.prisma.employee.findUnique({
      where: { id },
    });

    if (!employee) {
      throw new NotFoundException(`Employee with ID ${id} not found`);
    }

    return this.mapToEmployeeResponseDto(employee);
  }
  /**
   * Map Prisma employee object to EmployeeResponseDto
   * @param employee - Prisma employee object
   * @returns EmployeeResponseDto
   */
  private mapToEmployeeResponseDto(
    employee: Prisma.employeeGetPayload<object>,
  ): EmployeeResponseDto {
    return {
      id: employee.id,
      employeeId: employee.employeeId,
      firstName: employee.firstName,
      lastName: employee.lastName,
      createdAt: employee.createdAt,
      updatedAt: employee.updatedAt,
    };
  }
}
