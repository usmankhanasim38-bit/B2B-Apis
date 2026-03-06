import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosError } from 'axios';
import { catchError, firstValueFrom, retry, timer } from 'rxjs';

interface TokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
}

@Injectable()
export class DynamicsAuthService {
  private readonly logger = new Logger(DynamicsAuthService.name);
  private readonly tenantId: string;
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly baseUrl: string;
  private readonly tokenBufferSeconds: number;
  private readonly retryAttempts: number;
  private readonly retryDelay: number;

  private cachedToken: string | null = null;
  private tokenExpiresAt: number = 0;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.tenantId = this.configService.get<string>('d365.tenantId')!;
    this.clientId = this.configService.get<string>('d365.clientId')!;
    this.clientSecret = this.configService.get<string>('d365.clientSecret')!;
    this.baseUrl = this.configService.get<string>('d365.baseUrl')!;
    this.tokenBufferSeconds = this.configService.get<number>(
      'd365.tokenBufferSeconds',
      300,
    );
    this.retryAttempts = this.configService.get<number>(
      'http.retryAttempts',
      3,
    );
    this.retryDelay = this.configService.get<number>('http.retryDelay', 1000);
  }

  async getAccessToken(): Promise<string> {
    if (this.cachedToken && Date.now() < this.tokenExpiresAt) {
      this.logger.debug('Using cached D365 access token');
      return this.cachedToken;
    }

    this.logger.debug('Requesting new D365 access token');
    return this.requestNewToken();
  }

  private async requestNewToken(): Promise<string> {
    const tokenUrl = `https://login.microsoftonline.com/${this.tenantId}/oauth2/v2.0/token`;

    const params = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: this.clientId,
      client_secret: this.clientSecret,
      scope: `${this.baseUrl}/.default`,
    });

    const { data } = await firstValueFrom(
      this.httpService
        .post<TokenResponse>(tokenUrl, params.toString(), {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        })
        .pipe(
          retry({
            count: this.retryAttempts,
            delay: (error, retryCount) => {
              this.logger.warn(
                `Retry attempt ${retryCount} for D365 token request after error`,
              );
              return timer(this.retryDelay * retryCount);
            },
          }),
          catchError((error: AxiosError) => {
            this.logger.error(
              `Failed to obtain D365 access token: ${error.message}`,
              error.stack,
            );
            throw error;
          }),
        ),
    );

    this.cachedToken = data.access_token;
    this.tokenExpiresAt =
      Date.now() + (data.expires_in - this.tokenBufferSeconds) * 1000;

    this.logger.debug(
      `D365 access token obtained, expires in ${data.expires_in}s (buffered by ${this.tokenBufferSeconds}s)`,
    );

    return this.cachedToken as string;
  }
}
