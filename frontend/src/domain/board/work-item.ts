export type WorkItemStatusCategory = "TO_DO" | "IN_PROGRESS" | "DONE";

export type WorkItemStatus = WorkItemStatusCategory | (string & {});

export interface WorkItem {
  id: string;
  projectId: string;
  title: string;
  status: WorkItemStatus;
  statusId?: string | null;
  statusCategory?: WorkItemStatusCategory | string | null;
  order: number;
}

export interface BoardColumn {
  id?: string;
  key: WorkItemStatus;
  label: string;
  statusId?: string | null;
  statusCategory?: WorkItemStatusCategory | string | null;
  badgeClass: string;
  order?: number;
}

export const DEFAULT_BOARD_COLUMNS: BoardColumn[] = [
  {
    id: "0ef90298-6f41-4758-85a7-664200d7aba4",
    key: "TO_DO",
    label: "TO DO",
    statusId: "4d47df59-9838-42a6-a5a7-4c0c6de3a440",
    statusCategory: "TO_DO",
    badgeClass: "bg-slate-200/80 text-slate-700",
    order: 0,
  },
  {
    id: "e7b431ea-0299-481d-8984-d4bef14de782",
    key: "IN_PROGRESS",
    label: "IN PROGRESS",
    statusId: "c85c376b-117c-4ba9-bc9c-b021090d0e79",
    statusCategory: "IN_PROGRESS",
    badgeClass: "bg-blue-100 text-[#0052CC]",
    order: 1,
  },
  {
    id: "49f8e7d0-cd3c-47cc-bbba-37401cb57880",
    key: "DONE",
    label: "DONE",
    statusId: "20f7032a-0329-42a5-b43c-8b0f8399c45b",
    statusCategory: "DONE",
    badgeClass: "bg-emerald-100 text-[#006644]",
    order: 2,
  },
];
