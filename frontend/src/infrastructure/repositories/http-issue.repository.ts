import type { HttpClient } from "../http/http-client";

export interface IssueDto {
  id: string;
  projectId: string;
  issueNumber?: number;
  key?: string;
  summary: string;
  description?: string | null;
  issueTypeId?: string | null;
  statusId?: string | null;
  priorityId?: string | null;
  assigneeId?: string | null;
  reporterId?: string | null;
  parentIssueId?: string | null;
  dueDate?: string | null;
  storyPoints?: number | null;
  estimateSeconds?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateIssueInput {
  summary: string;
  description?: string;
  issueTypeId?: string;
  statusId?: string;
  priorityId?: string;
  assigneeId?: string;
  reporterId?: string;
  parentIssueId?: string;
  dueDate?: string;
  storyPoints?: number;
  estimateSeconds?: number;
}

export interface UpdateIssueInput {
  summary?: string;
  description?: string;
  issueTypeId?: string;
  statusId?: string;
  priorityId?: string;
  assigneeId?: string;
  parentIssueId?: string;
  dueDate?: string;
  storyPoints?: number;
  estimateSeconds?: number;
}

export interface ListIssuesQuery {
  offset?: number;
  limit?: number;
  search?: string;
  statusId?: string;
  assigneeId?: string;
  reporterId?: string;
  filterId?: string;
  sort?: "createdAt" | "updatedAt" | "issueNumber";
  direction?: "ASC" | "DESC";
}

export interface IssueCommentDto {
  id: string;
  issueId: string;
  content: string;
  authorId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface IssueLabelDto {
  id: string;
  projectId: string;
  name: string;
  color: string;
  createdAt?: string;
  updatedAt?: string;
}

export type IssueLinkType =
  | "BLOCKS"
  | "IS_BLOCKED_BY"
  | "RELATES_TO"
  | "DUPLICATES"
  | string;

export interface IssueLinkDto {
  id: string;
  issueId: string;
  targetIssueId: string;
  linkType: IssueLinkType;
  createdAt?: string;
}

export interface IssueWorklogDto {
  id: string;
  issueId: string;
  timeSpentSeconds: number;
  startedAt: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateWorklogInput {
  timeSpentSeconds: number;
  startedAt: string;
  description?: string;
}

export interface UpdateWorklogInput {
  timeSpentSeconds?: number;
  startedAt?: string;
  description?: string;
}

export interface PaginationQuery {
  limit?: number;
  offset?: number;
}

type PaginatedOrArray<T> = T[] | { items?: T[]; data?: T[]; total?: number };

function unwrapList<T>(res: PaginatedOrArray<T> | null | undefined): T[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.items)) return res.items;
  if (Array.isArray(res.data)) return res.data;
  return [];
}

function toQueryString(
  params: Record<string, string | number | undefined>,
): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      sp.set(key, String(value));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export class HttpIssueRepository {
  constructor(private readonly http: HttpClient) {}

  // --- Issues ---
  createIssue(projectId: string, input: CreateIssueInput): Promise<IssueDto> {
    return this.http.post<IssueDto>(
      `/projects/${encodeURIComponent(projectId)}/issues`,
      input,
    );
  }

  async listIssues(
    projectId: string,
    query?: ListIssuesQuery,
  ): Promise<IssueDto[]> {
    const qs = toQueryString({
      offset: query?.offset,
      limit: query?.limit,
      search: query?.search,
      statusId: query?.statusId,
      assigneeId: query?.assigneeId,
      reporterId: query?.reporterId,
      filterId: query?.filterId,
      sort: query?.sort,
      direction: query?.direction,
    });
    const res = await this.http.get<PaginatedOrArray<IssueDto>>(
      `/projects/${encodeURIComponent(projectId)}/issues${qs}`,
    );
    return unwrapList(res);
  }

  getIssue(issueId: string): Promise<IssueDto> {
    return this.http.get<IssueDto>(`/issues/${encodeURIComponent(issueId)}`);
  }

  updateIssue(issueId: string, input: UpdateIssueInput): Promise<IssueDto> {
    return this.http.patch<IssueDto>(
      `/issues/${encodeURIComponent(issueId)}`,
      input,
    );
  }

  deleteIssue(issueId: string): Promise<void> {
    return this.http.delete(`/issues/${encodeURIComponent(issueId)}`);
  }

  transitionIssue(issueId: string, statusId: string): Promise<IssueDto> {
    return this.http.post<IssueDto>(
      `/issues/${encodeURIComponent(issueId)}/transition`,
      { statusId },
    );
  }

  // --- Comments ---
  async listComments(issueId: string): Promise<IssueCommentDto[]> {
    const res = await this.http.get<PaginatedOrArray<IssueCommentDto>>(
      `/issues/${encodeURIComponent(issueId)}/comments`,
    );
    return unwrapList(res);
  }

  createComment(issueId: string, content: string): Promise<IssueCommentDto> {
    return this.http.post<IssueCommentDto>(
      `/issues/${encodeURIComponent(issueId)}/comments`,
      { content },
    );
  }

  updateComment(
    issueId: string,
    commentId: string,
    content: string,
  ): Promise<IssueCommentDto> {
    return this.http.patch<IssueCommentDto>(
      `/issues/${encodeURIComponent(issueId)}/comments/${encodeURIComponent(commentId)}`,
      { content },
    );
  }

  deleteComment(issueId: string, commentId: string): Promise<void> {
    return this.http.delete(
      `/issues/${encodeURIComponent(issueId)}/comments/${encodeURIComponent(commentId)}`,
    );
  }

  // --- Labels ---
  createProjectLabel(
    projectId: string,
    input: { name: string; color: string },
  ): Promise<IssueLabelDto> {
    return this.http.post<IssueLabelDto>(
      `/projects/${encodeURIComponent(projectId)}/labels`,
      input,
    );
  }

  async listProjectLabels(projectId: string): Promise<IssueLabelDto[]> {
    const res = await this.http.get<PaginatedOrArray<IssueLabelDto>>(
      `/projects/${encodeURIComponent(projectId)}/labels`,
    );
    return unwrapList(res);
  }

  async listIssueLabels(issueId: string): Promise<IssueLabelDto[]> {
    const res = await this.http.get<PaginatedOrArray<IssueLabelDto>>(
      `/issues/${encodeURIComponent(issueId)}/labels`,
    );
    return unwrapList(res);
  }

  updateLabel(
    labelId: string,
    input: { name?: string; color?: string },
  ): Promise<IssueLabelDto> {
    return this.http.patch<IssueLabelDto>(
      `/labels/${encodeURIComponent(labelId)}`,
      input,
    );
  }

  deleteLabel(labelId: string): Promise<void> {
    return this.http.delete(`/labels/${encodeURIComponent(labelId)}`);
  }

  attachLabelToIssue(issueId: string, labelId: string): Promise<void> {
    return this.http.post(
      `/issues/${encodeURIComponent(issueId)}/labels/${encodeURIComponent(labelId)}`,
    );
  }

  detachLabelFromIssue(issueId: string, labelId: string): Promise<void> {
    return this.http.delete(
      `/issues/${encodeURIComponent(issueId)}/labels/${encodeURIComponent(labelId)}`,
    );
  }

  // --- Links ---
  createLink(
    issueId: string,
    input: { targetIssueId: string; linkType: IssueLinkType },
  ): Promise<IssueLinkDto> {
    return this.http.post<IssueLinkDto>(
      `/issues/${encodeURIComponent(issueId)}/links`,
      input,
    );
  }

  async listLinks(issueId: string): Promise<IssueLinkDto[]> {
    const res = await this.http.get<PaginatedOrArray<IssueLinkDto>>(
      `/issues/${encodeURIComponent(issueId)}/links`,
    );
    return unwrapList(res);
  }

  deleteLink(issueId: string, linkId: string): Promise<void> {
    return this.http.delete(
      `/issues/${encodeURIComponent(issueId)}/links/${encodeURIComponent(linkId)}`,
    );
  }

  // --- Worklogs ---
  createWorklog(
    issueId: string,
    input: CreateWorklogInput,
  ): Promise<IssueWorklogDto> {
    return this.http.post<IssueWorklogDto>(
      `/issues/${encodeURIComponent(issueId)}/worklogs`,
      input,
    );
  }

  async listWorklogs(
    issueId: string,
    query?: PaginationQuery,
  ): Promise<IssueWorklogDto[]> {
    const qs = toQueryString({
      limit: query?.limit,
      offset: query?.offset,
    });
    const res = await this.http.get<PaginatedOrArray<IssueWorklogDto>>(
      `/issues/${encodeURIComponent(issueId)}/worklogs${qs}`,
    );
    return unwrapList(res);
  }

  updateWorklog(
    worklogId: string,
    input: UpdateWorklogInput,
  ): Promise<IssueWorklogDto> {
    return this.http.patch<IssueWorklogDto>(
      `/worklogs/${encodeURIComponent(worklogId)}`,
      input,
    );
  }

  deleteWorklog(worklogId: string): Promise<void> {
    return this.http.delete(`/worklogs/${encodeURIComponent(worklogId)}`);
  }
}
