import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosError } from 'axios';
import { catchError, firstValueFrom, retry, timer } from 'rxjs';
import { DynamicsAuthService } from './dynamics-auth.service';

export interface ODataResponse<T = Record<string, unknown>> {
  '@odata.context': string;
  '@odata.count'?: number;
  value: T[];
}

export interface ODataEntitySet {
  name: string;
  kind: string;
  url: string;
}

export interface ODataQueryOptions {
  $filter?: string;
  $select?: string;
  $top?: number;
  $skip?: number;
  $orderby?: string;
  $count?: boolean;
  'cross-company'?: boolean;
}

@Injectable()
export class DynamicsHttpService {
  private readonly logger = new Logger(DynamicsHttpService.name);
  private readonly baseUrl: string;
  private readonly timeout: number;
  private readonly retryAttempts: number;
  private readonly retryDelay: number;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly authService: DynamicsAuthService,
  ) {
    this.baseUrl = this.configService.get<string>('d365.baseUrl')!;
    // Coerce to number; use 90s default if unset (set D365_TIMEOUT=90000 in .env if Employees/timeouts occur)
    const rawTimeout = this.configService.get<number | string>(
      'd365.timeout',
      90000,
    );
    this.timeout =
      typeof rawTimeout === 'number'
        ? rawTimeout
        : parseInt(String(rawTimeout), 10) || 90000;
    this.retryAttempts = this.configService.get<number>(
      'http.retryAttempts',
      3,
    );
    this.retryDelay = this.configService.get<number>('http.retryDelay', 1000);
  }

  async getEntityList(): Promise<ODataResponse<ODataEntitySet>> {
    const token = await this.authService.getAccessToken();
    const url = `${this.baseUrl}/data/`;

    this.logger.debug('Fetching D365 entity list');

    const { data } = await firstValueFrom(
      this.httpService
        .get<ODataResponse<ODataEntitySet>>(url, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          timeout: this.timeout,
        })
        .pipe(
          retry({
            count: this.retryAttempts,
            delay: (error, retryCount) => {
              this.logger.warn(
                `Retry attempt ${retryCount} for D365 entity list after error`,
              );
              return timer(this.retryDelay * retryCount);
            },
          }),
          catchError((error: AxiosError) => {
            this.logger.error(
              `Failed to fetch D365 entity list: ${error.message}`,
              error.stack,
            );
            throw error;
          }),
        ),
    );

    this.logger.debug(
      `Fetched ${data.value?.length ?? 0} entity sets from D365`,
    );

    return data;
  }

  async queryEntity(
    entityName: string,
    queryOptions?: ODataQueryOptions,
  ): Promise<ODataResponse> {
    const token = await this.authService.getAccessToken();
    const url = `${this.baseUrl}/data/${entityName}`;

    this.logger.debug(
      `[HTTP] Original query options: ${JSON.stringify(queryOptions, null, 2)}`,
    );

    // Build query string manually with proper encoding
    const queryParts: string[] = [];
    if (queryOptions?.$filter) {
      // Manually encode the filter value, ensuring quotes are encoded as %27
      const encodedFilter = queryOptions.$filter
        .replace(/ /g, '%20')
        .replace(/'/g, '%27');
      this.logger.debug(`[HTTP] Original filter: ${queryOptions.$filter}`);
      this.logger.debug(`[HTTP] Encoded filter: ${encodedFilter}`);
      queryParts.push(`$filter=${encodedFilter}`);
    }
    if (queryOptions?.$select) {
      queryParts.push(`$select=${encodeURIComponent(queryOptions.$select)}`);
    }
    if (queryOptions?.$top !== undefined) {
      queryParts.push(`$top=${queryOptions.$top}`);
    }
    if (queryOptions?.$skip !== undefined) {
      queryParts.push(`$skip=${queryOptions.$skip}`);
    }
    if (queryOptions?.$orderby) {
      queryParts.push(`$orderby=${encodeURIComponent(queryOptions.$orderby)}`);
    }
    if (queryOptions?.$count) {
      queryParts.push(`$count=true`);
    }
    if (queryOptions?.['cross-company']) {
      queryParts.push(`cross-company=true`);
    }

    const fullUrl =
      queryParts.length > 0 ? `${url}?${queryParts.join('&')}` : url;

    this.logger.log(`🌐 [HTTP] Full URL being called: ${fullUrl}`);
    this.logger.debug(`[HTTP] Token prefix: ${token.substring(0, 20)}...`);

    const response = await firstValueFrom(
      this.httpService
        .get<ODataResponse>(fullUrl, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          timeout: this.timeout,
        })
        .pipe(
          retry({
            count: this.retryAttempts,
            delay: (error, retryCount) => {
              this.logger.warn(
                `Retry attempt ${retryCount} for D365 entity ${entityName} after error`,
              );
              return timer(this.retryDelay * retryCount);
            },
          }),
          catchError((error: AxiosError) => {
            this.logger.error(
              `Failed to query D365 entity ${entityName}: ${error.message}`,
            );
            this.logger.error(`Response status: ${error.response?.status}`);
            this.logger.error(
              `Response data: ${JSON.stringify(error.response?.data)}`,
            );
            throw error;
          }),
        ),
    );

    const { data, status, headers } = response;

    this.logger.log(
      `✅ [HTTP] Response Status: ${status}, Records: ${data.value?.length ?? 0} from ${entityName}`,
    );
    this.logger.debug(`[HTTP] Response headers: ${JSON.stringify(headers)}`);
    this.logger.debug(
      `[HTTP] Raw response data: ${JSON.stringify(data, null, 2)}`,
    );

    if (data.value?.length === 0) {
      this.logger.warn(`⚠️ [HTTP] Empty result set for URL: ${url}`);
      this.logger.warn(
        `[HTTP] This could indicate: auth issue, wrong filter, or no matching data`,
      );
    }

    return data;
  }

  async getEntityRecord(
    entityName: string,
    recordId: string,
    selectFields?: string,
  ): Promise<Record<string, unknown>> {
    const token = await this.authService.getAccessToken();
    const url = `${this.baseUrl}/data/${entityName}(${recordId})`;

    const params: Record<string, string> = {};
    if (selectFields) params['$select'] = selectFields;

    this.logger.debug(`Fetching D365 record: ${entityName}(${recordId})`);

    const { data } = await firstValueFrom(
      this.httpService
        .get<Record<string, unknown>>(url, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          params,
          timeout: this.timeout,
        })
        .pipe(
          retry({
            count: this.retryAttempts,
            delay: (error, retryCount) => {
              this.logger.warn(
                `Retry attempt ${retryCount} for D365 record ${entityName}(${recordId}) after error`,
              );
              return timer(this.retryDelay * retryCount);
            },
          }),
          catchError((error: AxiosError) => {
            this.logger.error(
              `Failed to fetch D365 record ${entityName}(${recordId}): ${error.message}`,
              error.stack,
            );
            throw error;
          }),
        ),
    );

    return data;
  }
}
