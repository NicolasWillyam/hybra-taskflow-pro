import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ID_GENERATOR,
  type IdGenerator,
} from '../../../../shared/application/ports/id-generator.port';
import {
  PROJECT_REPOSITORY,
  type ProjectRepository,
} from '../../../project/domain/repositories/project.repository';
import { ProjectAuthorizationService } from '../../../project/application/services/project-authorization.service';
import { IssueStatusCategory } from '../../domain/enums/issue-status-category.enum';
import { IssueTypeCategory } from '../../domain/enums/issue-type-category.enum';
import {
  ISSUE_REPOSITORY,
  type IssueRepository,
} from '../../domain/repositories/issue.repository';

@Injectable()
export class IssueUseCase {
  constructor(
    @Inject(ISSUE_REPOSITORY) private readonly issues: IssueRepository,
    @Inject(PROJECT_REPOSITORY) private readonly projects: ProjectRepository,
    private readonly access: ProjectAuthorizationService,
    @Inject(ID_GENERATOR) private readonly ids: IdGenerator,
  ) {}
  async create(input: {
    projectId: string;
    userId: string;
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
  }) {
    await this.access.assertCanEdit(input.projectId, input.userId);
    const project = await this.projects.findById(input.projectId);
    if (!project) throw new NotFoundException('Project not found');
    await this.issues.ensureDefaults(input.projectId);
    const [types, statuses, priorities] = await Promise.all([
      this.issues.listTypes(input.projectId),
      this.issues.listStatuses(input.projectId),
      this.issues.listPriorities(input.projectId),
    ]);
    const type = input.issueTypeId
      ? await this.issues.findType(input.projectId, input.issueTypeId)
      : types.find((x) => x.category === IssueTypeCategory.TASK);
    const status = input.statusId
      ? await this.issues.findStatus(input.projectId, input.statusId)
      : statuses.find((x) => x.isInitial);
    const priority = input.priorityId
      ? await this.issues.findPriority(input.projectId, input.priorityId)
      : priorities.find((x) => x.name === 'Medium');
    if (!type || !status || !priority)
      throw new BadRequestException(
        'Issue type, status, and priority must belong to the project',
      );
    const parent = await this.validateParent(
      input.projectId,
      input.parentIssueId,
      type.isSubtask,
    );
    if (input.assigneeId)
      await this.access.assertMember(input.projectId, input.assigneeId);
    if (input.reporterId && input.reporterId !== input.userId)
      await this.access.assertAdmin(input.projectId, input.userId);
    this.validateNumbers(input.storyPoints, input.estimateSeconds);
    return this.issues.createIssue({
      id: this.ids.generate(),
      projectId: input.projectId,
      projectKey: project.getKey(),
      summary: input.summary.trim(),
      description: input.description,
      issueTypeId: type.id,
      statusId: status.id,
      statusCategory: status.category,
      priorityId: priority.id,
      assigneeId: input.assigneeId,
      reporterId: input.reporterId ?? input.userId,
      parentIssueId: parent?.getId(),
      dueDate: input.dueDate,
      storyPoints: input.storyPoints,
      estimateSeconds: input.estimateSeconds,
      createdBy: input.userId,
      updatedBy: input.userId,
    });
  }
  async list(input: {
    projectId: string;
    userId: string;
    offset: number;
    limit: number;
    search?: string;
    statusId?: string;
    assigneeId?: string;
    reporterId?: string;
    filterId?: string;
    sort?: 'createdAt' | 'updatedAt' | 'issueNumber';
    direction?: 'ASC' | 'DESC';
  }) {
    await this.access.assertMember(input.projectId, input.userId);
    await this.issues.ensureDefaults(input.projectId);
    return this.issues.listIssues(input);
  }
  async get(id: string, userId: string) {
    const issue = await this.getOrFail(id);
    await this.access.assertMember(issue.getProjectId(), userId);
    return issue;
  }
  async update(input: {
    id: string;
    userId: string;
    summary?: string;
    description?: string | null;
    issueTypeId?: string;
    statusId?: string;
    priorityId?: string;
    assigneeId?: string | null;
    parentIssueId?: string | null;
    dueDate?: string | null;
    storyPoints?: number | null;
    estimateSeconds?: number | null;
  }) {
    const issue = await this.getOrFail(input.id);
    await this.access.assertCanEdit(issue.getProjectId(), input.userId);
    const projectId = issue.getProjectId();
    const typeId = input.issueTypeId ?? issue.getIssueTypeId();
    const type = await this.issues.findType(projectId, typeId);
    if (!type)
      throw new BadRequestException('Issue type must belong to the project');
    let statusId = issue.getStatusId(),
      statusCategory = issue.getStatusCategory();
    if (input.statusId) {
      const status = await this.issues.findStatus(projectId, input.statusId);
      if (!status)
        throw new BadRequestException(
          'Issue status must belong to the project',
        );
      statusId = status.id;
      statusCategory = status.category;
    }
    const priorityId = input.priorityId ?? issue.getPriorityId();
    if (!(await this.issues.findPriority(projectId, priorityId)))
      throw new BadRequestException(
        'Issue priority must belong to the project',
      );
    if (
      input.statusId &&
      !this.allowedTransition(issue.getStatusCategory(), statusCategory)
    )
      throw new BadRequestException('Invalid issue status transition');
    if (input.assigneeId)
      await this.access.assertMember(projectId, input.assigneeId);
    this.validateNumbers(input.storyPoints, input.estimateSeconds);
    const parentId =
      input.parentIssueId === undefined
        ? issue.getParentIssueId()
        : input.parentIssueId;
    await this.validateParent(
      projectId,
      parentId,
      type?.isSubtask ?? false,
      issue.getId(),
    );
    const patch: Partial<
      Pick<
        import('../../domain/entities/issue.entity').IssueProps,
        | 'summary'
        | 'description'
        | 'issueTypeId'
        | 'statusId'
        | 'statusCategory'
        | 'priorityId'
        | 'assigneeId'
        | 'parentIssueId'
        | 'dueDate'
        | 'storyPoints'
        | 'estimateSeconds'
      >
    > = {};
    if (input.summary !== undefined) patch.summary = input.summary.trim();
    if (input.description !== undefined) patch.description = input.description;
    if (input.issueTypeId !== undefined) patch.issueTypeId = input.issueTypeId;
    if (input.statusId !== undefined) {
      patch.statusId = statusId;
      patch.statusCategory = statusCategory;
    }
    if (input.priorityId !== undefined) patch.priorityId = priorityId;
    if (input.assigneeId !== undefined) patch.assigneeId = input.assigneeId;
    if (input.parentIssueId !== undefined)
      patch.parentIssueId = input.parentIssueId;
    if (input.dueDate !== undefined) patch.dueDate = input.dueDate;
    if (input.storyPoints !== undefined) patch.storyPoints = input.storyPoints;
    if (input.estimateSeconds !== undefined)
      patch.estimateSeconds = input.estimateSeconds;
    issue.update(patch, input.userId);
    return this.issues.saveIssue(issue);
  }
  async transition(input: { id: string; userId: string; statusId: string }) {
    const issue = await this.getOrFail(input.id);
    await this.access.assertCanEdit(issue.getProjectId(), input.userId);
    const status = await this.issues.findStatus(
      issue.getProjectId(),
      input.statusId,
    );
    if (!status)
      throw new BadRequestException('Target status must belong to the project');
    if (!this.allowedTransition(issue.getStatusCategory(), status.category))
      throw new BadRequestException('Invalid issue status transition');
    issue.transition(status.id, status.category, input.userId);
    return this.issues.saveIssue(issue);
  }
  async delete(id: string, userId: string) {
    const issue = await this.getOrFail(id);
    await this.access.assertAdmin(issue.getProjectId(), userId);
    await this.issues.softDeleteIssue(id);
  }
  async getOrFail(id: string) {
    const issue = await this.issues.getIssue(id);
    if (!issue) throw new NotFoundException('Issue not found');
    return issue;
  }
  async assertMember(issueId: string, userId: string) {
    const issue = await this.getOrFail(issueId);
    await this.access.assertMember(issue.getProjectId(), userId);
    return issue;
  }
  async assertCanEdit(issueId: string, userId: string) {
    const issue = await this.getOrFail(issueId);
    await this.access.assertCanEdit(issue.getProjectId(), userId);
    return issue;
  }
  async assertAdmin(issueId: string, userId: string) {
    const issue = await this.getOrFail(issueId);
    await this.access.assertAdmin(issue.getProjectId(), userId);
    return issue;
  }
  private allowedTransition(
    from: IssueStatusCategory,
    to: IssueStatusCategory,
  ) {
    if (from === to) return true;
    if (from === IssueStatusCategory.DONE)
      return to === IssueStatusCategory.IN_PROGRESS;
    if (from === IssueStatusCategory.TO_DO)
      return to === IssueStatusCategory.IN_PROGRESS;
    return to === IssueStatusCategory.TO_DO || to === IssueStatusCategory.DONE;
  }
  private validateNumbers(points?: number | null, estimate?: number | null) {
    if (points != null && points < 0)
      throw new BadRequestException('Story points cannot be negative');
    if (estimate != null && (!Number.isInteger(estimate) || estimate < 0))
      throw new BadRequestException(
        'Estimate seconds must be a non-negative integer',
      );
  }
  private async validateParent(
    projectId: string,
    parentId: string | null | undefined,
    isSubtask: boolean,
    issueId?: string,
  ) {
    if (isSubtask && !parentId)
      throw new BadRequestException('Sub-tasks require a parent issue');
    if (!isSubtask && parentId)
      throw new BadRequestException('Only sub-tasks can have a parent issue');
    if (!parentId) return null;
    const parent = await this.issues.getIssue(parentId);
    if (!parent || parent.getProjectId() !== projectId)
      throw new BadRequestException(
        'Parent issue must belong to the same project',
      );
    if (parent.getParentIssueId())
      throw new BadRequestException('Sub-tasks cannot be nested');
    if (issueId && (await this.issues.hasParentPath(parentId, issueId)))
      throw new BadRequestException('Parent relationship would create a cycle');
    return parent;
  }
}
