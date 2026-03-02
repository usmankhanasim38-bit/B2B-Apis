export interface D365ProjectData {
  ProjectID?: string;
  ProjectName?: string;
  Name?: string;
  Description?: string;
  Status?: string;
  StartDate?: string;
  EndDate?: string;
  Type?: string;
  ProjectType?: string;
  dataAreaId?: string;
  '@odata.context'?: string;
  '@odata.etag'?: string;
  [key: string]: any; // Allow other D365 fields
}
export interface LocalProjectData {
  Projectname: string;
  description: string | null;
  status: boolean;
  startDate: Date | null;
  endDate: Date | null;
  D365ProjectId: string;
  projectType: string | null;
  DataAreaId: string;
  // Location fields
  location?: string | null;
  locationCity?: string | null;
  locationFullAddress?: string | null;
  customerAccount?: string | null;
}
export class ProjectD365Mapper {
  static toLocalProject(
    d365Project: D365ProjectData,
    dataAreaId: string,
  ): LocalProjectData {
    const projectName = this.extractProjectName(d365Project);
    const projectId = this.extractProjectId(d365Project);

    if (!projectName || !projectId) {
      throw new Error('Invalid D365 project: Missing ProjectID or ProjectName');
    }
    return {
      Projectname: projectName,
      description: this.mapDescription(d365Project.Description),
      status: this.mapStatus(d365Project.Status),
      startDate: this.mapDate(d365Project.StartDate),
      endDate: this.mapDate(d365Project.EndDate),
      D365ProjectId: projectId,
      projectType: this.mapProjectType(d365Project),
      DataAreaId: dataAreaId,
    };
  }

  private static extractProjectName(d365Project: D365ProjectData): string {
    return (
      d365Project.ProjectName || d365Project.Name || d365Project.ProjectID || ''
    );
  }

  /**
   * Extract project ID from D365 data
   */
  private static extractProjectId(d365Project: D365ProjectData): string {
    return d365Project.ProjectID || '';
  }

  /**
   * Map description field
   * Converts to string or null if empty
   */
  private static mapDescription(description: any): string | null {
    if (!description) return null;
    const desc = String(description).trim();
    return desc.length > 0 ? desc : null;
  }

  /**
   * Map status field
   * D365 statuses: 'Active', 'InProcess', 'Completed', 'Cancelled', etc.
   * Local: boolean (true = active, false = inactive)
   */
  private static mapStatus(status: any): boolean {
    if (!status) return false;
    const statusStr = String(status).toLowerCase();
    const activeStatuses = ['active', 'inprocess', 'in process', 'inprogress'];
    return activeStatuses.includes(statusStr);
  }

  /**
   * Map date string to Date object
   * Handles various D365 date formats
   */
  private static mapDate(dateValue: any): Date | null {
    if (!dateValue) return null;

    try {
      const date = new Date(String(dateValue));
      // Check if date is valid
      if (isNaN(date.getTime())) return null;
      // Ignore very old dates (e.g., 1900-01-01)
      if (date.getFullYear() < 2000) return null;
      return date;
    } catch {
      return null;
    }
  }

  /**
   * Map project type
   * D365 may have Type or ProjectType field
   */
  private static mapProjectType(d365Project: D365ProjectData): string | null {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const type =
      d365Project.Type || d365Project.ProjectType || d365Project.projectType;
    if (!type) return null;
    return String(type).trim() || null;
  }

  /**
   * Extract sync metadata for logging/tracking
   */
  static extractSyncMetadata(d365Project: D365ProjectData): {
    etag?: string;
    odataContext?: string;
    syncedFields: number;
  } {
    return {
      etag: d365Project['@odata.etag'],
      odataContext: d365Project['@odata.context'],
      syncedFields: Object.keys(d365Project).length,
    };
  }
}
