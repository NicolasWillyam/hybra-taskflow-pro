export type IssuePriorityOption = "Highest" | "High" | "Medium" | "Low";

export type ActivityFilterTab =
  | "All"
  | "Comments"
  | "History"
  | "Work log"
  | "Approvals";

export type DetailFieldKey =
  | "assignee"
  | "reporter"
  | "priority"
  | "labels"
  | "dueDate"
  | "timeTracking"
  | "startDate"
  | "category"
  | "team";

export interface JiraUserOption {
  id: string;
  name: string;
  email?: string;
  avatarUrl?: string | null;
}

export interface WorkflowStatusOption {
  id: string;
  name: string;
  category?: string | null;
  position?: number;
}

export interface ChildIssueItem {
  id: string;
  key: string;
  title: string;
  statusName: string;
  statusCategory?: string | null;
  priority: IssuePriorityOption;
  assigneeId: string | null;
  done: boolean;
}

export interface LinkedIssueItem {
  id: string;
  key: string;
  relation: string;
  title: string;
  statusName: string;
  statusCategory?: string | null;
  priority: IssuePriorityOption;
  assigneeId: string | null;
}

export interface IssueAttachmentItem {
  id: string;
  name: string;
  url: string;
  mimeType?: string;
  sizeLabel: string;
  uploadedAgo: string;
  isImage?: boolean;
}

export interface IssueActivityEntry {
  id: string;
  type: "comment" | "history" | "worklog" | "approval";
  actorId?: string | null;
  actorName: string;
  actorAvatarUrl?: string | null;
  timeAgo: string;
  summary: string;
  fromValue?: string;
  toValue?: string;
  commentText?: string;
  canEditDelete?: boolean;
}

export interface IssueDetailData {
  id: string;
  key: string;
  projectId?: string;
  statusId?: string | null;
  statusName: string;
  statusCategory?: string | null;
  title: string;
  description: string;
  assigneeId: string | null;
  reporterId: string | null;
  priority: IssuePriorityOption;
  labels: string[];
  dueDate: string | null;
  timeTracking: {
    loggedText: string;
    remainingText: string;
    progressPercent: number;
    includeChildIssues: boolean;
  };
  startDate: string | null;
  category: string | null;
  team: string | null;
  createdAgo: string;
  updatedAgo: string;
  watchers: number;
  likes: number;
  childIssues: ChildIssueItem[];
  linkedIssues: LinkedIssueItem[];
  attachments: IssueAttachmentItem[];
  activities: IssueActivityEntry[];
}

export function getUserInitials(name?: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getStatusBadgeClass(category?: string | null): string {
  switch ((category ?? "").toUpperCase()) {
    case "DONE":
      return "bg-[#E3FCEF] text-[#006644] hover:bg-[#E3FCEF]";
    case "IN_PROGRESS":
      return "bg-[#E9F2FF] text-[#0052CC] hover:bg-[#E9F2FF]";
    default:
      return "bg-[#EBECF0] text-[#42526E] hover:bg-[#EBECF0]";
  }
}
