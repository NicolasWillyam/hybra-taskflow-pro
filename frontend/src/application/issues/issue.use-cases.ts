import type {
  CreateIssueInput,
  CreateWorklogInput,
  HttpIssueRepository,
  IssueLinkType,
  ListIssuesQuery,
  PaginationQuery,
  UpdateIssueInput,
  UpdateWorklogInput,
} from "@/infrastructure/repositories/http-issue.repository";

export class CreateIssueUseCase {
  constructor(private readonly repo: HttpIssueRepository) {}
  execute(projectId: string, input: CreateIssueInput) {
    return this.repo.createIssue(projectId, input);
  }
}

export class ListIssuesUseCase {
  constructor(private readonly repo: HttpIssueRepository) {}
  execute(projectId: string, query?: ListIssuesQuery) {
    return this.repo.listIssues(projectId, query);
  }
}

export class GetIssueUseCase {
  constructor(private readonly repo: HttpIssueRepository) {}
  execute(issueId: string) {
    return this.repo.getIssue(issueId);
  }
}

export class UpdateIssueUseCase {
  constructor(private readonly repo: HttpIssueRepository) {}
  execute(issueId: string, input: UpdateIssueInput) {
    return this.repo.updateIssue(issueId, input);
  }
}

export class DeleteIssueUseCase {
  constructor(private readonly repo: HttpIssueRepository) {}
  execute(issueId: string) {
    return this.repo.deleteIssue(issueId);
  }
}

export class TransitionIssueUseCase {
  constructor(private readonly repo: HttpIssueRepository) {}
  execute(issueId: string, statusId: string) {
    return this.repo.transitionIssue(issueId, statusId);
  }
}

export class IssueCommentsUseCase {
  constructor(private readonly repo: HttpIssueRepository) {}
  list(issueId: string) {
    return this.repo.listComments(issueId);
  }
  create(issueId: string, content: string) {
    return this.repo.createComment(issueId, content);
  }
  update(issueId: string, commentId: string, content: string) {
    return this.repo.updateComment(issueId, commentId, content);
  }
  remove(issueId: string, commentId: string) {
    return this.repo.deleteComment(issueId, commentId);
  }
}

export class IssueLabelsUseCase {
  constructor(private readonly repo: HttpIssueRepository) {}
  createProjectLabel(
    projectId: string,
    input: { name: string; color: string },
  ) {
    return this.repo.createProjectLabel(projectId, input);
  }
  listProjectLabels(projectId: string) {
    return this.repo.listProjectLabels(projectId);
  }
  listIssueLabels(issueId: string) {
    return this.repo.listIssueLabels(issueId);
  }
  updateLabel(labelId: string, input: { name?: string; color?: string }) {
    return this.repo.updateLabel(labelId, input);
  }
  deleteLabel(labelId: string) {
    return this.repo.deleteLabel(labelId);
  }
  attach(issueId: string, labelId: string) {
    return this.repo.attachLabelToIssue(issueId, labelId);
  }
  detach(issueId: string, labelId: string) {
    return this.repo.detachLabelFromIssue(issueId, labelId);
  }
}

export class IssueLinksUseCase {
  constructor(private readonly repo: HttpIssueRepository) {}
  create(
    issueId: string,
    input: { targetIssueId: string; linkType: IssueLinkType },
  ) {
    return this.repo.createLink(issueId, input);
  }
  list(issueId: string) {
    return this.repo.listLinks(issueId);
  }
  remove(issueId: string, linkId: string) {
    return this.repo.deleteLink(issueId, linkId);
  }
}

export class IssueWorklogsUseCase {
  constructor(private readonly repo: HttpIssueRepository) {}
  create(issueId: string, input: CreateWorklogInput) {
    return this.repo.createWorklog(issueId, input);
  }
  list(issueId: string, query?: PaginationQuery) {
    return this.repo.listWorklogs(issueId, query);
  }
  update(worklogId: string, input: UpdateWorklogInput) {
    return this.repo.updateWorklog(worklogId, input);
  }
  remove(worklogId: string) {
    return this.repo.deleteWorklog(worklogId);
  }
}
