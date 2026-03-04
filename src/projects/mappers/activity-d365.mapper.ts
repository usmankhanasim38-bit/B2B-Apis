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

export interface D365ProjectTaskRow {
  TaskId?: string;
  TaskElementId?: string;
  ParentTaskElementId?: string;
  ProjectId?: string;
  TaskName?: string;
  [key: string]: unknown;
}

export interface D365ProjBudgetLineRow {
  ActivityNumber?: string;
  TotalBudget?: number;
  ProjId?: string;
  [key: string]: unknown;
}

export class ActivityD365Mapper {
  static toLocalActivityData(
    row: D365ProjectPlanRow,
    projectId: string,
    options?: {
      projectTasksLookup?: Map<string, D365ProjectTaskRow>; // key: TaskElementId
      budgetLinesLookup?: Map<string, number>; // key: ActivityNumber, value: sum of TotalBudget
    },
  ): {
    projectId: string;
    taskId: string;
    taskElementId: string;
    parentTaskId: string | null;
    activityNumber: string | null;
    outlineLevel: number | null;
    displaySequence: number | null;
    name: string;
    status: string | null;
    timeType: string | null;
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

    // Get taskElementId from TIProjectPlans
    const taskElementId = row.HierarchyTreeTable_ElementNumber ?? taskId;

    // Find matching ProjectTask by matching TaskElementId with taskElementId
    const matchingProjectTask = options?.projectTasksLookup?.get(taskElementId);
    const activityNumber = matchingProjectTask?.TaskId ?? null;

    // Get budget amount from ProjBudgetLines using activityNumber
    let budgetAmount = row.TaskCostAtComplete ?? row.TaskProjectedCost ?? null;
    if (activityNumber && options?.budgetLinesLookup) {
      const totalBudget = options.budgetLinesLookup.get(activityNumber);
      if (totalBudget !== undefined) {
        budgetAmount = totalBudget;
      }
    }

    return {
      projectId,
      taskId,
      taskElementId,
      parentTaskId: parentHierarchyId,
      activityNumber,
      outlineLevel: row.HierarchyLevel ?? null,
      displaySequence: row.TaskSiblingNumber ?? null,
      name: (row.TaskName ?? '').toString(),
      status: row.TaskStatus ?? null,
      timeType: row.ActivityTaskTimeType ?? null,
      unit: row.BOQUnit ?? null,
      quantity: quantity || null,
      BOQunitRate: unitRate || null,
      BOQamount: amount || null,
      BOQbudgetamount: budgetAmount,
    };
  }
}
