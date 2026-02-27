export interface D365ProjectPlanRow {
  HierarchyTaskId?: number;
  ParentHierarchyTaskId?: number;
  HierarchyLevel?: number;
  TaskSiblingNumber?: number;
  HierarchyTreeTable_ElementNumber?: string;
  TaskName?: string;
  TaskStatus?: string;
  ActivityTaskTimeType?: string;
  BOQUnit?: string;
  PROBOQUnitQuantity?: number;
  PROBOQUnitPrice?: number;
  TaskCostAtComplete?: number;
  TaskProjectedCost?: number;
  TaskCategory?: string;
  TaskPriority?: string;
  EndNode?: string;
  [key: string]: unknown;
}

export class ActivityD365Mapper {
  static toLocalActivityData(
    row: D365ProjectPlanRow,
    projectId: string,
  ): {
    projectId: string;
    taskId: string;
    taskElementId: string;
    parentTaskId: string | null;
    outlineLevel: number | null;
    displaySequence: number | null;
    name: string;
    status: string | null;
    timeType: string | null;
    refRecId: bigint | null;
    unit: string | null;
    quantity: number | null;
    BOQunitRate: number | null;
    BOQamount: number | null;
    BOQbudgetamount: number | null;
  } {
    const taskId = row.HierarchyTaskId?.toString() ?? '';
    const parentHierarchyId =
      row.ParentHierarchyTaskId && row.ParentHierarchyTaskId > 0
        ? row.ParentHierarchyTaskId.toString()
        : null;

    const quantity = row.PROBOQUnitQuantity ?? 0;
    const unitRate = row.PROBOQUnitPrice ?? 0;
    const amount = quantity * unitRate;

    return {
      projectId,
      taskId,
      taskElementId: row.HierarchyTreeTable_ElementNumber ?? taskId,
      parentTaskId: parentHierarchyId,
      outlineLevel: row.HierarchyLevel ?? null,
      displaySequence: row.TaskSiblingNumber ?? null,
      name: (row.TaskName ?? '').toString(),
      status: row.TaskStatus ?? null,
      timeType: row.ActivityTaskTimeType ?? null,
      refRecId: null,
      unit: row.BOQUnit ?? null,
      quantity: quantity || null,
      BOQunitRate: unitRate || null,
      BOQamount: amount || null,
      BOQbudgetamount: row.TaskCostAtComplete ?? row.TaskProjectedCost ?? null,
    };
  }
}
