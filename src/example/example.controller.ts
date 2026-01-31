import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  CreateExampleDto,
  ExampleListResponseDto,
  ExampleQueryDto,
  ExampleResponseDto,
  UpdateExampleDto,
} from './dto';
import { ExampleService } from './example.service';

@ApiTags('Example')
@Controller('example')
export class ExampleController {
  constructor(private readonly exampleService: ExampleService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new example' })
  @ApiCreatedResponse({ description: 'Example created successfully' })
  create(@Body() createExampleDto: CreateExampleDto): ExampleResponseDto {
    return this.exampleService.create(createExampleDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all examples with pagination' })
  @ApiOkResponse({ description: 'List of examples' })
  findAll(@Query() query: ExampleQueryDto): ExampleListResponseDto {
    return this.exampleService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single example by ID' })
  @ApiOkResponse({ description: 'Example found' })
  @ApiNotFoundResponse({ description: 'Example not found' })
  findOne(@Param('id', ParseIntPipe) id: number): ExampleResponseDto {
    return this.exampleService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an example' })
  @ApiOkResponse({ description: 'Example updated successfully' })
  @ApiNotFoundResponse({ description: 'Example not found' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateExampleDto: UpdateExampleDto,
  ): ExampleResponseDto {
    return this.exampleService.update(id, updateExampleDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an example' })
  @ApiNoContentResponse({ description: 'Example deleted successfully' })
  @ApiNotFoundResponse({ description: 'Example not found' })
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.exampleService.remove(id);
  }
}
