import { IssueUseCase } from './issue.use-case';
import { IssueStatusCategory } from '../../domain/enums/issue-status-category.enum';
import { IssueTypeCategory } from '../../domain/enums/issue-type-category.enum';

describe('IssueUseCase', () => {
  const repository = {
    ensureDefaults: jest.fn(), listTypes: jest.fn(), listStatuses: jest.fn(), listPriorities: jest.fn(), createIssue: jest.fn(),
  };
  const projects = { findById: jest.fn() };
  const authorization = { assertMember: jest.fn(), assertCanEdit: jest.fn(), assertAdmin: jest.fn() };
  const ids = { generate: jest.fn(() => 'issue-id') };
  let useCase: IssueUseCase;
  beforeEach(() => {
    jest.clearAllMocks();
    projects.findById.mockResolvedValue({ getKey: () => 'DEMO' });
    repository.listTypes.mockResolvedValue([{ id: 'task-type', category: IssueTypeCategory.TASK, isSubtask: false }]);
    repository.findType = jest.fn(async (_projectId: string, id: string) => id === 'sub' ? { id, category: IssueTypeCategory.SUBTASK, isSubtask: true } : null);
    repository.listStatuses.mockResolvedValue([{ id: 'todo', category: IssueStatusCategory.TO_DO, isInitial: true }]);
    repository.listPriorities.mockResolvedValue([{ id: 'medium', name: 'Medium' }]);
    repository.createIssue.mockImplementation(async (input) => input);
    useCase = new IssueUseCase(repository as never, projects as never, authorization as never, ids);
  });
  it('defaults the reporter to the authenticated user and asks persistence for an atomic sequence number', async () => {
    const result = await useCase.create({ projectId: 'project-id', userId: 'user-id', summary: 'Build feature' });
    expect(repository.createIssue).toHaveBeenCalledWith(expect.objectContaining({ projectKey: 'DEMO', reporterId: 'user-id', statusId: 'todo', issueTypeId: 'task-type', priorityId: 'medium' }));
    expect(result.reporterId).toBe('user-id');
  });
  it('rejects a parent issue from a different project', async () => {
    repository.getIssue = jest.fn().mockResolvedValue({ getProjectId: () => 'another-project' });
    await expect(useCase.create({ projectId: 'project-id', userId: 'user-id', summary: 'Subtask', issueTypeId: 'sub', parentIssueId: 'foreign' })).rejects.toThrow('Parent issue must belong to the same project');
    expect(repository.createIssue).not.toHaveBeenCalled();
  });
  it('rejects a status that is not configured for the project', async () => {
    repository.findStatus = jest.fn().mockResolvedValue(null);
    await expect(useCase.create({ projectId: 'project-id', userId: 'user-id', summary: 'Bad status', statusId: 'foreign-status' })).rejects.toThrow('Issue type, status, and priority must belong to the project');
    expect(repository.createIssue).not.toHaveBeenCalled();
  });
  it('does not allow a non-admin to report an issue as another project member', async () => {
    authorization.assertAdmin.mockRejectedValueOnce(new Error('forbidden'));
    await expect(useCase.create({ projectId: 'project-id', userId: 'user-id', reporterId: 'other-user', summary: 'Forged reporter' })).rejects.toThrow('forbidden');
    expect(repository.createIssue).not.toHaveBeenCalled();
  });

  it('rejects assigning an Issue to a user who is not a member of its Project', async () => {
    const issue = {
      getProjectId: () => 'project-id',
      getIssueTypeId: () => 'task-type',
      getStatusId: () => 'todo',
      getStatusCategory: () => IssueStatusCategory.TO_DO,
      getPriorityId: () => 'medium',
      getParentIssueId: () => null,
      getId: () => 'issue-id',
      update: jest.fn(),
    };
    repository.getIssue = jest.fn().mockResolvedValue(issue);
    repository.findType.mockResolvedValue({ id: 'task-type', isSubtask: false });
    repository.findPriority = jest.fn().mockResolvedValue({ id: 'medium' });
    repository.saveIssue = jest.fn();
    authorization.assertMember.mockRejectedValueOnce(new Error('assignee is not a Project member'));

    await expect(useCase.update({ id: 'issue-id', userId: 'actor-id', assigneeId: 'foreign-user' }))
      .rejects.toThrow('assignee is not a Project member');
    expect(authorization.assertCanEdit).toHaveBeenCalledWith('project-id', 'actor-id');
    expect(authorization.assertMember).toHaveBeenCalledWith('project-id', 'foreign-user');
    expect(repository.saveIssue).not.toHaveBeenCalled();
  });

  it('allows clearing an Issue assignee without treating null as a member ID', async () => {
    const issue = {
      getProjectId: () => 'project-id',
      getIssueTypeId: () => 'task-type',
      getStatusId: () => 'todo',
      getStatusCategory: () => IssueStatusCategory.TO_DO,
      getPriorityId: () => 'medium',
      getParentIssueId: () => null,
      getId: () => 'issue-id',
      update: jest.fn(),
    };
    repository.getIssue = jest.fn().mockResolvedValue(issue);
    repository.findType.mockResolvedValue({ id: 'task-type', isSubtask: false });
    repository.findPriority = jest.fn().mockResolvedValue({ id: 'medium' });
    repository.saveIssue = jest.fn().mockResolvedValue(issue);

    await useCase.update({ id: 'issue-id', userId: 'actor-id', assigneeId: null });

    expect(issue.update).toHaveBeenCalledWith(expect.objectContaining({ assigneeId: null }), 'actor-id');
    expect(authorization.assertMember).not.toHaveBeenCalled();
    expect(repository.saveIssue).toHaveBeenCalledWith(issue);
  });
});
