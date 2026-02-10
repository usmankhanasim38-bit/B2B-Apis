import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import {
  CreateUserDto,
  UpdateUserDto,
  UserQueryDto,
  UserResponseDto,
  UserListResponseDto,
} from './dto';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { User } from '@prisma/client';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(PermissionsGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @RequirePermissions({ resource: 'users', action: 'create' })
  @ApiOperation({ summary: 'Create a new user (Super Admin only)' })
  @ApiCreatedResponse({
    description: 'User created successfully',
    type: UserResponseDto,
  })
  async create(
    @Body() createUserDto: CreateUserDto,
    @CurrentUser() currentUser: User,
  ) {
    return this.usersService.create(createUserDto, currentUser.id);
  }

  @Get()
  @RequirePermissions({ resource: 'users', action: 'read' })
  @ApiOperation({ summary: 'Get all users with pagination and filtering' })
  @ApiOkResponse({
    description: 'List of users',
    type: UserListResponseDto,
  })
  async findAll(@Query() query: UserQueryDto) {
    return this.usersService.findAll(query);
  }

  @Get(':id')
  @RequirePermissions({ resource: 'users', action: 'read' })
  @ApiOperation({ summary: 'Get a user by ID' })
  @ApiOkResponse({ description: 'User found', type: UserResponseDto })
  @ApiNotFoundResponse({ description: 'User not found' })
  async findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions({ resource: 'users', action: 'update' })
  @ApiOperation({ summary: 'Update a user (Super Admin only)' })
  @ApiOkResponse({
    description: 'User updated successfully',
    type: UserResponseDto,
  })
  @ApiNotFoundResponse({ description: 'User not found' })
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser() currentUser: User,
  ) {
    return this.usersService.update(id, updateUserDto, currentUser.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions({ resource: 'users', action: 'delete' })
  @ApiOperation({ summary: 'Deactivate a user (Super Admin only)' })
  @ApiNoContentResponse({ description: 'User deactivated successfully' })
  @ApiNotFoundResponse({ description: 'User not found' })
  async remove(@Param('id') id: string, @CurrentUser() currentUser: User) {
    await this.usersService.remove(id, currentUser.id);
  }

  @Patch(':id/activate')
  @RequirePermissions({ resource: 'users', action: 'update' })
  @ApiOperation({ summary: 'Activate a deactivated user' })
  @ApiOkResponse({ description: 'User activated successfully' })
  @ApiNotFoundResponse({ description: 'User not found' })
  async activate(@Param('id') id: string, @CurrentUser() currentUser: User) {
    await this.usersService.activate(id, currentUser.id);
    return { message: 'User activated successfully' };
  }

  @Patch(':id/reset-password')
  @RequirePermissions({ resource: 'users', action: 'update' })
  @ApiOperation({
    summary: 'Reset user password and generate temporary password',
  })
  @ApiOkResponse({ description: 'Password reset successfully' })
  @ApiNotFoundResponse({ description: 'User not found' })
  async resetPassword(
    @Param('id') id: string,
    @CurrentUser() currentUser: User,
  ) {
    return this.usersService.resetPassword(id, currentUser.id);
  }
}
