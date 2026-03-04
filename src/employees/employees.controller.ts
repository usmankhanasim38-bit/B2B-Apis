import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { EmployeesService } from './employees.service';
import { CreateEmployeeDto, EmployeeResponseDto } from './dto';
import { Public } from '../auth/decorators';
import { ApiResponseDto } from '../common/dto';

@ApiTags('Employees')
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Post()
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new employee',
    description: 'Creates a new employee record in the system.',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Employee created successfully',
    type: EmployeeResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Employee with this ID already exists',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid request data',
  })
  async createEmployee(
    @Body() dto: CreateEmployeeDto,
  ): Promise<ApiResponseDto<EmployeeResponseDto>> {
    const employee = await this.employeesService.createEmployee(dto);
    return new ApiResponseDto(
      HttpStatus.CREATED,
      'Employee created successfully',
      employee,
    );
  }

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Get all employees',
    description: 'Retrieves a list of all employees in the system.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Employees retrieved successfully',
    type: [EmployeeResponseDto],
  })
  async getAllEmployees(): Promise<ApiResponseDto<EmployeeResponseDto[]>> {
    const employees = await this.employeesService.getAllEmployees();
    return new ApiResponseDto(
      HttpStatus.OK,
      employees.length > 0
        ? 'Employees retrieved successfully'
        : 'No employees found',
      employees,
      employees.length,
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
