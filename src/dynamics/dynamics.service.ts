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
    options?: { defaultTop?: number },
  ): Promise<DynamicsEntityResponseDto> {
    this.logger.debug(`Querying entity: ${entityName}`);

    const top = options?.defaultTop ?? query.$top;
    const odataResponse = await this.dynamicsHttpService.queryEntity(
      entityName,
      {
        $filter: query.$filter,
        $select: query.$select,
        $top: top,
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

  // ==================== Entity-specific (same as queryEntity with fixed entity name) ====================

  async getWorkDoneHeaders(query: DynamicsQueryDto) {
    return this.queryEntity('WDApprovedHeaders', query);
  }

  async getWorkDoneLines(query: DynamicsQueryDto) {
    return this.queryEntity('WDApprovedLines', query);
  }

  async getProjectContractLines(query: DynamicsQueryDto) {
    return this.queryEntity('ProjectContractLines', query);
  }

  async getTIContractLineItems(query: DynamicsQueryDto) {
    return this.queryEntity('TIContractLineItemsEntity', query);
  }

  async getProjectBudgetLines(query: DynamicsQueryDto) {
    return this.queryEntity('ProjBudgetLines', query);
  }

  async getProjects(query: DynamicsQueryDto) {
    return this.queryEntity('Projects', query);
  }
  async getProjectById(
    projectId: string,
    dataAreaId: string = 'ps',
  ): Promise<Record<string, unknown>> {
    this.logger.debug(
      `Fetching project: ${projectId} from dataAreaId: ${dataAreaId}`,
    );

    // Dynamics 365 F&O Projects entity uses composite key: ProjectID + dataAreaId
    // Both are required to uniquely identify a project
    const recordId = `ProjectID='${projectId}',dataAreaId='${dataAreaId}'`;

    return this.dynamicsHttpService.getEntityRecord('Projects', recordId);
  }

  /** Employees: default $top=1000 when not provided to avoid unbounded D365 responses. */
  async getEmployees(query: DynamicsQueryDto) {
    return this.queryEntity('Employees', query, {
      defaultTop: query.$top ?? 1000,
    });
  }
}
