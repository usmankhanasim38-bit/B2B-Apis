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
    const queryOptions: {
      $filter?: string;
      $select?: string;
      $top?: number;
      $skip?: number;
      $orderby?: string;
      $count?: boolean;
      'cross-company'?: boolean;
    } = {
      $filter: query.$filter,
      $select: query.$select,
      $top: top,
      $skip: query.$skip,
      $orderby: query.$orderby,
      $count: query.$count,
    };

    if (query['cross-company']) {
      queryOptions['cross-company'] = true;
    }

    const odataResponse = await this.dynamicsHttpService.queryEntity(
      entityName,
      queryOptions,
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

  async getProjectTasks(query: DynamicsQueryDto) {
    return this.queryEntity('ProjectTasks', query);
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

  /**
   * Get Assets (TILeaseTables) for a specific project.
   * @param projectId - The project ID to filter assets by (CustProjId field)
   * @returns Assets data from D365 F&O
   */
  async getAssets(projectId: string): Promise<DynamicsEntityResponseDto> {
    this.logger.log(`🚀 [ASSETS] Fetching assets for project: ${projectId}`);

    const safeProjectId = projectId.replace(/'/g, "''");
    const filter = `CustProjId eq '${safeProjectId}'`;
    this.logger.debug(`[ASSETS] OData Filter: ${filter} (cross-company=true)`);

    const result = await this.queryEntity('TILeaseTables', {
      $filter: filter,
      'cross-company': true,
    });

    this.logger.log(
      `✅ [ASSETS] Successfully fetched ${result.value?.length ?? 0} assets for project: ${projectId}`,
    );

    if (result.value?.length === 0) {
      this.logger.warn(`⚠️ [ASSETS] No assets found. Possible reasons:`);
      this.logger.warn(
        `   1) Project ID '${projectId}' doesn't exist in TILeaseTables`,
      );
      this.logger.warn(
        `   2) Project has no assets/leases assigned in any company (cross-company query)`,
      );
      this.logger.warn(
        `   3) Service account might have limited data access permissions`,
      );
    }

    return result;
  }

  /**
   * Get Warehouse location data by WarehouseId.
   * @param warehouseId - The warehouse ID (typically same as project ID)
   * @returns Warehouse data from D365 F&O including latitude/longitude
   */
  async getWarehouse(warehouseId: string): Promise<DynamicsEntityResponseDto> {
    this.logger.log(
      `🚀 [WAREHOUSE] Fetching warehouse location for: ${warehouseId}`,
    );

    const filter = `WarehouseId eq '${warehouseId}'`;
    this.logger.debug(`[WAREHOUSE] OData Filter: ${filter} (cross-company)`);

    const result = await this.queryEntity('Warehouses', {
      $filter: filter,
    });

    this.logger.log(
      `✅ [WAREHOUSE] Successfully fetched ${result.value?.length ?? 0} warehouse records`,
    );

    if (result.value?.length === 0) {
      this.logger.warn(
        `⚠️ [WAREHOUSE] No warehouse found for WarehouseId: ${warehouseId}`,
      );
    }

    return result;
  }
}
