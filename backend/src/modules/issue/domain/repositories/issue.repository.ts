import { Issue } from '../entities/issue.entity';
import {
  IssueCommentRecord,
  IssueLabelRecord,
  IssueLinkRecord,
  IssueWorklogRecord,
} from '../entities/issue-child-records';
import {
  IssuePriorityRecord,
  IssueStatusRecord,
  IssueTypeRecord,
} from '../entities/issue-configuration.entity';
import { IssueStatusCategory } from '../enums/issue-status-category.enum';
import { BoardType } from '../../../board/domain/enums/board-type.enum';

export const ISSUE_REPOSITORY = Symbol('ISSUE_REPOSITORY');
export interface IssueRepository {
  ensureDefaults(projectId: string): Promise<void>;
  listTypes(projectId: string): Promise<IssueTypeRecord[]>;
  listStatuses(projectId: string): Promise<IssueStatusRecord[]>;
  listPriorities(projectId: string): Promise<IssuePriorityRecord[]>;
  findType(projectId: string, id: string): Promise<IssueTypeRecord | null>;
  findStatus(projectId: string, id: string): Promise<IssueStatusRecord | null>;
  findPriority(
    projectId: string,
    id: string,
  ): Promise<IssuePriorityRecord | null>;
  findTypeById(id: string): Promise<IssueTypeRecord | null>;
  findStatusById(id: string): Promise<IssueStatusRecord | null>;
  findPriorityById(id: string): Promise<IssuePriorityRecord | null>;
  saveType(
    value: Partial<IssueTypeRecord> &
      Pick<IssueTypeRecord, 'projectId' | 'name' | 'category'>,
  ): Promise<IssueTypeRecord>;
  saveStatus(
    value: Partial<IssueStatusRecord> &
      Pick<IssueStatusRecord, 'projectId' | 'name' | 'category'>,
  ): Promise<IssueStatusRecord>;
  savePriority(
    value: Partial<IssuePriorityRecord> &
      Pick<IssuePriorityRecord, 'projectId' | 'name' | 'level'>,
  ): Promise<IssuePriorityRecord>;
  deleteType(projectId: string, id: string): Promise<void>;
  deleteStatus(projectId: string, id: string): Promise<void>;
  deletePriority(projectId: string, id: string): Promise<void>;
  createIssue(input: {
    id: string;
    projectId: string;
    projectKey: string;
    summary: string;
    description?: string | null;
    issueTypeId: string;
    statusId: string;
    statusCategory: IssueStatusCategory;
    priorityId: string;
    assigneeId?: string | null;
    reporterId: string;
    parentIssueId?: string | null;
    dueDate?: string | null;
    storyPoints?: number | null;
    estimateSeconds?: number | null;
    createdBy: string;
    updatedBy: string;
  }): Promise<Issue>;
  getIssue(id: string): Promise<Issue | null>;
  listIssues(input: {
    projectId: string;
    offset: number;
    limit: number;
    search?: string;
    statusId?: string;
    assigneeId?: string;
    reporterId?: string;
    filterId?: string;
    sort?: 'createdAt' | 'updatedAt' | 'issueNumber';
    direction?: 'ASC' | 'DESC';
  }): Promise<{ items: Issue[]; total: number }>;
  saveIssue(issue: Issue): Promise<Issue>;
  softDeleteIssue(id: string): Promise<void>;
  hasParentPath(parentId: string, childId: string): Promise<boolean>;
  listComments(issueId: string): Promise<IssueCommentRecord[]>;
  findComment(id: string): Promise<IssueCommentRecord | null>;
  saveComment(
    value: Partial<IssueCommentRecord> &
      Pick<IssueCommentRecord, 'issueId' | 'authorId' | 'content'>,
  ): Promise<IssueCommentRecord>;
  deleteComment(id: string): Promise<void>;
  listLabels(projectId: string): Promise<IssueLabelRecord[]>;
  listIssueLabels(issueId: string): Promise<IssueLabelRecord[]>;
  findLabel(id: string): Promise<IssueLabelRecord | null>;
  saveLabel(
    value: Partial<IssueLabelRecord> &
      Pick<IssueLabelRecord, 'projectId' | 'name'>,
  ): Promise<IssueLabelRecord>;
  deleteLabel(projectId: string, id: string): Promise<void>;
  assignLabel(
    projectId: string,
    issueId: string,
    labelId: string,
  ): Promise<void>;
  unassignLabel(issueId: string, labelId: string): Promise<void>;
  listLinks(issueId: string): Promise<IssueLinkRecord[]>;
  findLink(id: string): Promise<IssueLinkRecord | null>;
  saveLink(
    value: Partial<IssueLinkRecord> &
      Pick<
        IssueLinkRecord,
        | 'projectId'
        | 'sourceIssueId'
        | 'targetIssueId'
        | 'linkType'
        | 'createdBy'
      >,
  ): Promise<IssueLinkRecord>;
  deleteLink(id: string): Promise<void>;
  listWorklogs(
    issueId: string,
    offset: number,
    limit: number,
  ): Promise<{ items: IssueWorklogRecord[]; total: number }>;
  findWorklog(id: string): Promise<IssueWorklogRecord | null>;
  saveWorklog(
    value: Partial<IssueWorklogRecord> &
      Pick<
        IssueWorklogRecord,
        'issueId' | 'userId' | 'timeSpentSeconds' | 'startedAt'
      >,
  ): Promise<IssueWorklogRecord>;
  deleteWorklog(id: string): Promise<void>;
}
