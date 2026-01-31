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
  CreatePostDto,
  ExampleListResponseDto,
  ExampleQueryDto,
  ExampleResponseDto,
  UpdateExampleDto,
} from './dto';
import {
  ExampleHttpService,
  Post as PostType,
  User,
} from './example-http.service';
import { ExampleService } from './example.service';

@ApiTags('Example')
@Controller('example')
export class ExampleController {
  constructor(
    private readonly exampleService: ExampleService,
    private readonly exampleHttpService: ExampleHttpService,
  ) {}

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

  // ============ HTTP Client Examples ============

  @Get('http/posts')
  @ApiOperation({ summary: 'Fetch posts from external API (HTTP GET example)' })
  @ApiOkResponse({ description: 'List of posts from JSONPlaceholder' })
  async getExternalPosts(): Promise<PostType[]> {
    return this.exampleHttpService.getPosts();
  }

  @Get('http/posts/:id')
  @ApiOperation({
    summary: 'Fetch a single post by ID (HTTP GET with path param)',
  })
  @ApiOkResponse({ description: 'Post details' })
  async getExternalPostById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PostType> {
    return this.exampleHttpService.getPostById(id);
  }

  @Get('http/users/:userId/posts')
  @ApiOperation({
    summary: 'Fetch posts by user ID (HTTP GET with query params)',
  })
  @ApiOkResponse({ description: 'List of posts for the user' })
  async getExternalPostsByUser(
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<PostType[]> {
    return this.exampleHttpService.getPostsByUserId(userId);
  }

  @Post('http/posts')
  @ApiOperation({
    summary: 'Create a post via external API (HTTP POST example)',
  })
  @ApiCreatedResponse({ description: 'Post created successfully' })
  async createExternalPost(
    @Body() createPostDto: CreatePostDto,
  ): Promise<PostType> {
    return this.exampleHttpService.createPost(createPostDto);
  }

  @Patch('http/posts/:id')
  @ApiOperation({
    summary: 'Update a post via external API (HTTP PUT example)',
  })
  @ApiOkResponse({ description: 'Post updated successfully' })
  async updateExternalPost(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateData: Partial<CreatePostDto>,
  ): Promise<PostType> {
    return this.exampleHttpService.updatePost(id, updateData);
  }

  @Delete('http/posts/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a post via external API (HTTP DELETE example)',
  })
  @ApiNoContentResponse({ description: 'Post deleted successfully' })
  async deleteExternalPost(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    return this.exampleHttpService.deletePost(id);
  }

  @Get('http/users/:id')
  @ApiOperation({
    summary: 'Fetch user with custom headers (HTTP GET with headers)',
  })
  @ApiOkResponse({ description: 'User details' })
  async getExternalUserWithHeaders(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<User> {
    return this.exampleHttpService.getUserWithHeaders(id);
  }
}
