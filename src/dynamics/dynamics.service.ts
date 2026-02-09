import { Injectable, Logger } from '@nestjs/common';
import { DynamicsEntityResponseDto, DynamicsQueryDto } from './dto';
import { DynamicsHttpService } from './dynamics-http.service';

@Injectable()
export class DynamicsService {
  private readonly logger = new Logger(DynamicsService.name);

  constructor(private readonly dynamicsHttpService: DynamicsHttpService) {}

  async getEntityList(
    search?: string,
  ): Promise<{ name: string; url: string }[]> {
    this.logger.debug('Fetching available D365 entity list');

    const response = await this.dynamicsHttpService.getEntityList();
    let entities = response.value.map((e) => ({ name: e.name, url: e.url }));

    if (search) {
      const searchLower = search.toLowerCase();
      entities = entities.filter((e) =>
        e.name.toLowerCase().includes(searchLower),
      );
    }

    return entities;
  }

  async queryEntity(
    entityName: string,
    query: DynamicsQueryDto,
  ): Promise<DynamicsEntityResponseDto> {
    this.logger.debug(`Querying entity: ${entityName}`);

    const odataResponse = await this.dynamicsHttpService.queryEntity(
      entityName,
      {
        $filter: query.$filter,
        $select: query.$select,
        $top: query.$top,
        $skip: query.$skip,
        $orderby: query.$orderby,
        $count: query.$count,
      },
    );

    return {
      context: odataResponse['@odata.context'],
      count: odataResponse['@odata.count'],
      value: odataResponse.value,
    };
  }

  async getEntityRecord(
    entityName: string,
    recordId: string,
    selectFields?: string,
  ): Promise<Record<string, unknown>> {
    this.logger.debug(`Fetching record ${recordId} from entity: ${entityName}`);

    return this.dynamicsHttpService.getEntityRecord(
      entityName,
      recordId,
      selectFields,
    );
  }
}
