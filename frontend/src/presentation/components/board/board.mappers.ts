import type { WorkItem, WorkItemStatus } from "@/domain/board/work-item";
import type {
  IssueDetailData,
  IssueStatusOption,
} from "@/presentation/components/board/IssueDetailModal";

export function mapWorkStatusToModalStatus(
  status: WorkItemStatus,
): IssueStatusOption {
  if (status === "TODO") return "TO DO";
  return status;
}

export function mapModalStatusToWorkStatus(
  status: IssueStatusOption,
): WorkItemStatus {
  if (status === "TO DO" || status === "DONE") return "TODO";
  return status;
}

export function formatProjectTitle(projectId: string): string {
  return projectId === "landing-page"
    ? "Landing page"
    : projectId.replaceAll("-", " ");
}

export function buildIssueDetailFromWorkItem(
  item: WorkItem,
  index: number,
  projectKeyPrefix = "LP",
): IssueDetailData {
  return {
    id: item.id,
    key: `${projectKeyPrefix}-${1 + index}`,
    title: item.title,
    description: "",
    status: mapWorkStatusToModalStatus(item.status),
    assignee: null,
    reporter: "Sam Lee",
    priority: "Highest",
    labels: [],
    dueDate: "25 OCT",
    timeTracking: {
      loggedText: "1w 4d 4h 50m logged",
      remainingText: "1w remaining",
      progressPercent: 72,
      includeChildIssues: true,
    },
    startDate: null,
    category: null,
    team: null,
    createdAgo: "15 minutes ago",
    updatedAgo: "13 minutes ago",
    watchers: 1,
    likes: 0,
    childIssues: [],
    linkedIssues: [],
    activities: [
      {
        id: `created-${item.id}`,
        type: "history",
        actorName: "Sam Lee",
        actorInitials: "SL",
        actorBg: "bg-slate-900",
        timeAgo: "Just now",
        summary: "created the Issue",
      },
    ],
  };
}
