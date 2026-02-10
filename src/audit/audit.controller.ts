import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiOkResponse,
  ApiNotFoundResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AuditService } from './audit.service';
import {
  AuditLogQueryDto,
  AuditLogListResponseDto,
  AuditLogResponseDto,
} from './dto';

@ApiTags('Audit')
@ApiBearerAuth()
@Controller('audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @ApiOperation({ summary: 'Get all audit logs (Super Admin only)' })
  @ApiOkResponse({
    description: 'List of audit logs',
    type: AuditLogListResponseDto,
  })
  async findAll(@Query() query: AuditLogQueryDto) {
    return this.auditService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific audit log by ID' })
  @ApiOkResponse({ description: 'Audit log found', type: AuditLogResponseDto })
  @ApiNotFoundResponse({ description: 'Audit log not found' })
  async findOne(@Param('id') id: string) {
    return this.auditService.findOne(id);
  }
}
