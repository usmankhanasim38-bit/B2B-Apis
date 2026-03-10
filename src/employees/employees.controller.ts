import { Controller, Get, Param, Query, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { EmployeesService } from './employees.service';
import { EmployeeResponseDto, EmployeeFilterDto } from './dto';
import { Public } from '../auth/decorators';
import { PaginatedResponseDto, ApiResponseDto } from '../common/dto';

@ApiTags('Employees')
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Get all employees',
    description:
      'Retrieves a list of all employees in the system with pagination support. Search by employee ID, first name, or last name.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Employees retrieved successfully with pagination',
    type: [EmployeeResponseDto],
  })
  async getAllEmployees(
    @Query() filterDto: EmployeeFilterDto,
  ): Promise<PaginatedResponseDto<EmployeeResponseDto>> {
    const page = Number(filterDto.page) || 1;
    const limit = Number(filterDto.limit) || 10;

    const { data, total } = await this.employeesService.getAllEmployees(
      page,
      limit,
      filterDto.search,
    );

    return new PaginatedResponseDto(
      HttpStatus.OK,
      data.length > 0
        ? 'Employees retrieved successfully'
        : 'No employees found',
      data,
      page,
      limit,
      total,
    );
  }

  @Get(':id')
  @Public()
  @ApiOperation({
    summary: 'Get employee by ID',
    description: 'Retrieves a specific employee by their internal ID.',
  })
  @ApiParam({
    name: 'id',
    description: 'Internal employee ID',
    example: 'cmlxw5vx00000r685u6iiimkc',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Employee retrieved successfully',
    type: EmployeeResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Employee not found',
  })
  async getEmployeeById(
    @Param('id') id: string,
  ): Promise<ApiResponseDto<EmployeeResponseDto>> {
    const employee = await this.employeesService.getEmployeeById(id);
    return new ApiResponseDto(
      HttpStatus.OK,
      'Employee retrieved successfully',
      employee,
    );
  }
}
