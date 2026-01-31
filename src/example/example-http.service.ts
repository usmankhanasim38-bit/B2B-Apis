import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosError } from 'axios';
import { catchError, firstValueFrom, retry, timer } from 'rxjs';

export interface Post {
  userId: number;
  id: number;
  title: string;
  body: string;
}

export interface User {
  id: number;
  name: string;
  username: string;
  email: string;
}

@Injectable()
export class ExampleHttpService {
  private readonly logger = new Logger(ExampleHttpService.name);
  private readonly baseUrl = 'https://jsonplaceholder.typicode.com';
  private readonly retryAttempts: number;
  private readonly retryDelay: number;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.retryAttempts = this.configService.get<number>(
      'http.retryAttempts',
      3,
    );
    this.retryDelay = this.configService.get<number>('http.retryDelay', 1000);
  }

  /**
   * Simple GET request example
   */
  async getPosts(): Promise<Post[]> {
    this.logger.debug('Fetching posts from JSONPlaceholder API');

    const { data } = await firstValueFrom(
      this.httpService.get<Post[]>(`${this.baseUrl}/posts`).pipe(
        retry({
          count: this.retryAttempts,
          delay: (error, retryCount) => {
            this.logger.warn(
              `Retry attempt ${retryCount} for getPosts after error`,
            );
            return timer(this.retryDelay * retryCount);
          },
        }),
        catchError((error: AxiosError) => {
          this.logger.error(
            `Failed to fetch posts: ${error.message}`,
            error.stack,
          );
          throw error;
        }),
      ),
    );

    this.logger.debug(`Fetched ${data.length} posts`);
    return data;
  }

  /**
   * GET request with path parameter
   */
  async getPostById(id: number): Promise<Post> {
    this.logger.debug(`Fetching post with id: ${id}`);

    const { data } = await firstValueFrom(
      this.httpService.get<Post>(`${this.baseUrl}/posts/${id}`).pipe(
        catchError((error: AxiosError) => {
          this.logger.error(
            `Failed to fetch post ${id}: ${error.message}`,
            error.stack,
          );
          throw error;
        }),
      ),
    );

    return data;
  }

  /**
   * GET request with query parameters
   */
  async getPostsByUserId(userId: number): Promise<Post[]> {
    this.logger.debug(`Fetching posts for user: ${userId}`);

    const { data } = await firstValueFrom(
      this.httpService
        .get<Post[]>(`${this.baseUrl}/posts`, {
          params: { userId },
        })
        .pipe(
          catchError((error: AxiosError) => {
            this.logger.error(
              `Failed to fetch posts for user ${userId}: ${error.message}`,
              error.stack,
            );
            throw error;
          }),
        ),
    );

    this.logger.debug(`Fetched ${data.length} posts for user ${userId}`);
    return data;
  }

  /**
   * POST request example
   */
  async createPost(post: Omit<Post, 'id'>): Promise<Post> {
    this.logger.debug('Creating new post');

    const { data } = await firstValueFrom(
      this.httpService.post<Post>(`${this.baseUrl}/posts`, post).pipe(
        catchError((error: AxiosError) => {
          this.logger.error(
            `Failed to create post: ${error.message}`,
            error.stack,
          );
          throw error;
        }),
      ),
    );

    this.logger.debug(`Created post with id: ${data.id}`);
    return data;
  }

  /**
   * PUT request example
   */
  async updatePost(id: number, post: Partial<Post>): Promise<Post> {
    this.logger.debug(`Updating post with id: ${id}`);

    const { data } = await firstValueFrom(
      this.httpService.put<Post>(`${this.baseUrl}/posts/${id}`, post).pipe(
        catchError((error: AxiosError) => {
          this.logger.error(
            `Failed to update post ${id}: ${error.message}`,
            error.stack,
          );
          throw error;
        }),
      ),
    );

    return data;
  }

  /**
   * DELETE request example
   */
  async deletePost(id: number): Promise<void> {
    this.logger.debug(`Deleting post with id: ${id}`);

    await firstValueFrom(
      this.httpService.delete(`${this.baseUrl}/posts/${id}`).pipe(
        catchError((error: AxiosError) => {
          this.logger.error(
            `Failed to delete post ${id}: ${error.message}`,
            error.stack,
          );
          throw error;
        }),
      ),
    );

    this.logger.debug(`Deleted post with id: ${id}`);
  }

  /**
   * GET request with custom headers
   */
  async getUserWithHeaders(id: number): Promise<User> {
    this.logger.debug(`Fetching user with id: ${id} using custom headers`);

    const { data } = await firstValueFrom(
      this.httpService
        .get<User>(`${this.baseUrl}/users/${id}`, {
          headers: {
            'X-Custom-Header': 'custom-value',
            Authorization: 'Bearer example-token',
          },
        })
        .pipe(
          catchError((error: AxiosError) => {
            this.logger.error(
              `Failed to fetch user ${id}: ${error.message}`,
              error.stack,
            );
            throw error;
          }),
        ),
    );

    return data;
  }
}
