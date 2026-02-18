import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiOkResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { PermissionsService } from './permissions.service';
import { PermissionsByCategoryDto } from './dto';

@ApiTags('Permissions')
@ApiBearerAuth()
@Controller('permissions')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all permissions grouped by category' })
  @ApiOkResponse({
    description: 'List of permissions grouped by category',
    type: [PermissionsByCategoryDto],
  })
  async findAll() {
    return this.permissionsService.findAllGroupedByCategory();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a permission by ID' })
  @ApiOkResponse({ description: 'Permission found' })
  async findOne(@Param('id') id: string) {
    return this.permissionsService.findOne(id);
  }
}
