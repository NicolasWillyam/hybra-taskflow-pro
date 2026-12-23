import { GetCurrentUserUseCase } from "@/application/auth/get-current-user.use-case";
import { LoginUseCase } from "@/application/auth/login.use-case";
import { LogoutUseCase } from "@/application/auth/logout.use-case";
import { CalculateProjectProgressUseCase } from "@/application/projects/calculate-project-progress.use-case";
import { GetProjectsUseCase } from "@/application/projects/get-projects.use-case";
import { CheckPermissionUseCase } from "@/application/rbac/check-permission.use-case";
import { AssignTaskUseCase } from "@/application/tasks/assign-task.use-case";
import { CreateTaskUseCase } from "@/application/tasks/create-task.use-case";
import { FilterTasksUseCase } from "@/application/tasks/filter-tasks.use-case";
import { MoveTaskStatusUseCase } from "@/application/tasks/move-task-status.use-case";
import { ListAssigneesUseCase } from "@/application/users/list-assignees.use-case";
import { UpdateProfileUseCase } from "@/application/users/update-profile.use-case";
import { httpClient } from "../http/http-client";
import { attachTokenRefreshInterceptor } from "../http/token-refresh.interceptor";
import { HttpAuditLogRepository } from "../repositories/http-audit-log.repository";
import { HttpAuthRepository } from "../repositories/http-auth.repository";
import { HttpProjectRepository } from "../repositories/http-project.repository";
import { HttpRbacRepository } from "../repositories/http-rbac.repository";
import { HttpSecurityRepository } from "../repositories/http-security.repository";
import { HttpTaskRepository } from "../repositories/http-task.repository";
import { HttpUserRepository } from "../repositories/http-user.repository";
import {
  HttpBoardRepository,
  type CreateBoardInput,
  type UpdateBoardInput,
  type UpsertBoardFilterInput,
} from "../board/http-board-column.repository";
import type { BoardColumnConfig } from "@/domain/board/board-column.entity";
import { RequestRegisterOtpUseCase } from "@/application/auth/request-register-otp.use-case";
import { VerifyRegisterOtpUseCase } from "@/application/auth/verify-register-otp.use-case";
import { ResendRegisterOtpUseCase } from "@/application/auth/resend-register-otp.use-case";
import { CompleteRegistrationUseCase } from "@/application/auth/complete-register-otp.use-case";
import { ArchiveWorkspaceUseCase } from "@/application/workspaces/archive-workspace.use-case";
import { CreateWorkspaceUseCase } from "@/application/workspaces/create-workspace.use-case";
import { GetWorkspaceUseCase } from "@/application/workspaces/get-workspace.use-case";
import { ListWorkspacesUseCase } from "@/application/workspaces/list-workspaces.use-case";
import { UpdateWorkspaceUseCase } from "@/application/workspaces/update-workspace.use-case";
import { HttpWorkspaceRepository } from "../repositories/http-workspace.repository";
import { CreateProjectUseCase } from "@/application/projects/create-project.use-case";
import { UpdateProjectUseCase } from "@/application/projects/update-project.use-case";
import { ArchiveProjectUseCase } from "@/application/projects/archive-project.use-case";
import { RestoreProjectUseCase } from "@/application/projects/restore-project.use-case";
import { AddProjectMemberUseCase } from "@/application/projects/add-project-member.use-case";
import { UpdateProjectMemberRoleUseCase } from "@/application/projects/update-project-member-role.use-case";
import { RemoveProjectMemberUseCase } from "@/application/projects/remove-project-member.use-case";

import {
  HttpIssueRepository,
  type CreateIssueInput,
  type CreateWorklogInput,
  type IssueLinkType,
  type ListIssuesQuery,
  type PaginationQuery,
  type UpdateIssueInput,
  type UpdateWorklogInput,
} from "../repositories/http-issue.repository";
import {
  CreateIssueUseCase,
  DeleteIssueUseCase,
  GetIssueUseCase,
  IssueCommentsUseCase,
  IssueLabelsUseCase,
  IssueLinksUseCase,
  IssueWorklogsUseCase,
  ListIssuesUseCase,
  TransitionIssueUseCase,
  UpdateIssueUseCase,
} from "@/application/issues/issue.use-cases";

const authRepository = new HttpAuthRepository(httpClient);
const userRepository = new HttpUserRepository();
const rbacRepository = new HttpRbacRepository(httpClient);
const securityRepository = new HttpSecurityRepository(httpClient);
const auditLogRepository = new HttpAuditLogRepository(httpClient);
const projectRepository = new HttpProjectRepository(httpClient);
const workspaceRepository = new HttpWorkspaceRepository(httpClient);
const taskRepository = new HttpTaskRepository(httpClient, true);
const boardRepository = new HttpBoardRepository(httpClient);
const issueRepository = new HttpIssueRepository(httpClient);

const issueCommentsUseCase = new IssueCommentsUseCase(issueRepository);
const issueLabelsUseCase = new IssueLabelsUseCase(issueRepository);
const issueLinksUseCase = new IssueLinksUseCase(issueRepository);
const issueWorklogsUseCase = new IssueWorklogsUseCase(issueRepository);

attachTokenRefreshInterceptor(httpClient, async () => {
  try {
    const tokens = await authRepository.refresh();
    return tokens.accessToken;
  } catch {
    return null;
  }
});

export const container = {
  httpClient,
  repositories: {
    auth: authRepository,
    user: userRepository,
    rbac: rbacRepository,
    security: securityRepository,
    auditLog: auditLogRepository,
    project: projectRepository,
    workspace: workspaceRepository,
    task: taskRepository,
    board: boardRepository,
    issue: issueRepository,
  },
  useCases: {
    login: new LoginUseCase(authRepository),
    logout: new LogoutUseCase(authRepository),
    getCurrentUser: new GetCurrentUserUseCase(authRepository),
    listUsers: (params?: { page?: number; limit?: number; search?: string }) =>
      userRepository.getUsers({
        page: params?.page ?? 1,
        limit: params?.limit ?? 100,
        search: params?.search,
      }),
    listAssignees: new ListAssigneesUseCase(userRepository),
    updateProfile: new UpdateProfileUseCase(userRepository),
    checkPermission: new CheckPermissionUseCase(),
    listWorkspaces: new ListWorkspacesUseCase(workspaceRepository),
    getWorkspace: new GetWorkspaceUseCase(workspaceRepository),
    createWorkspace: new CreateWorkspaceUseCase(workspaceRepository),
    updateWorkspace: new UpdateWorkspaceUseCase(workspaceRepository),
    archiveWorkspace: new ArchiveWorkspaceUseCase(workspaceRepository),
    calculateProjectProgress: new CalculateProjectProgressUseCase(),
    createTask: new CreateTaskUseCase(taskRepository),
    assignTask: new AssignTaskUseCase(taskRepository),
    moveTaskStatus: new MoveTaskStatusUseCase(taskRepository),
    filterTasks: new FilterTasksUseCase(),

    // Boards
    listBoards: (projectId: string) => boardRepository.listBoards(projectId),
    getBoard: (boardId: string) => boardRepository.getBoard(boardId),
    createBoard: (projectId: string, input: CreateBoardInput) =>
      boardRepository.createBoard(projectId, input),
    updateBoard: (boardId: string, input: UpdateBoardInput) =>
      boardRepository.updateBoard(boardId, input),
    deleteBoard: (boardId: string) => boardRepository.deleteBoard(boardId),
    getBoardColumns: (projectId: string) =>
      boardRepository.getColumns(projectId),
    saveBoardColumns: (projectId: string, columns: BoardColumnConfig[]) =>
      boardRepository.saveColumns(projectId, columns),
    listBoardFilters: (boardId: string) => boardRepository.listFilters(boardId),
    createBoardFilter: (boardId: string, input: UpsertBoardFilterInput) =>
      boardRepository.createFilter(boardId, input),
    updateBoardFilter: (
      boardId: string,
      filterId: string,
      input: Partial<UpsertBoardFilterInput>,
    ) => boardRepository.updateFilter(boardId, filterId, input),
    deleteBoardFilter: (boardId: string, filterId: string) =>
      boardRepository.deleteFilter(boardId, filterId),

    // Projects
    getProjects: new GetProjectsUseCase(projectRepository),
    createProject: new CreateProjectUseCase(projectRepository),
    updateProject: new UpdateProjectUseCase(projectRepository),
    archiveProject: new ArchiveProjectUseCase(projectRepository),
    restoreProject: new RestoreProjectUseCase(projectRepository),
    addProjectMember: new AddProjectMemberUseCase(projectRepository),
    updateProjectMemberRole: new UpdateProjectMemberRoleUseCase(
      projectRepository,
    ),
    removeProjectMember: new RemoveProjectMemberUseCase(projectRepository),

    // Issues
    createIssue: new CreateIssueUseCase(issueRepository),
    listIssues: new ListIssuesUseCase(issueRepository),
    getIssue: new GetIssueUseCase(issueRepository),
    updateIssue: new UpdateIssueUseCase(issueRepository),
    deleteIssue: new DeleteIssueUseCase(issueRepository),
    transitionIssue: new TransitionIssueUseCase(issueRepository),
    issueComments: issueCommentsUseCase,
    issueLabels: issueLabelsUseCase,
    issueLinks: issueLinksUseCase,
    issueWorklogs: issueWorklogsUseCase,

    // Issue sub-resource shortcuts khớp API spec
    listIssueComments: (issueId: string) => issueCommentsUseCase.list(issueId),
    createIssueComment: (issueId: string, content: string) =>
      issueCommentsUseCase.create(issueId, content),
    updateIssueComment: (issueId: string, commentId: string, content: string) =>
      issueCommentsUseCase.update(issueId, commentId, content),
    deleteIssueComment: (issueId: string, commentId: string) =>
      issueCommentsUseCase.remove(issueId, commentId),

    createProjectLabel: (
      projectId: string,
      input: { name: string; color: string },
    ) => issueLabelsUseCase.createProjectLabel(projectId, input),
    listProjectLabels: (projectId: string) =>
      issueLabelsUseCase.listProjectLabels(projectId),
    listIssueLabels: (issueId: string) =>
      issueLabelsUseCase.listIssueLabels(issueId),
    updateLabel: (labelId: string, input: { name?: string; color?: string }) =>
      issueLabelsUseCase.updateLabel(labelId, input),
    deleteLabel: (labelId: string) => issueLabelsUseCase.deleteLabel(labelId),
    attachIssueLabel: (issueId: string, labelId: string) =>
      issueLabelsUseCase.attach(issueId, labelId),
    detachIssueLabel: (issueId: string, labelId: string) =>
      issueLabelsUseCase.detach(issueId, labelId),

    createIssueLink: (
      issueId: string,
      input: { targetIssueId: string; linkType: IssueLinkType },
    ) => issueLinksUseCase.create(issueId, input),
    listIssueLinks: (issueId: string) => issueLinksUseCase.list(issueId),
    deleteIssueLink: (issueId: string, linkId: string) =>
      issueLinksUseCase.remove(issueId, linkId),

    createIssueWorklog: (issueId: string, input: CreateWorklogInput) =>
      issueWorklogsUseCase.create(issueId, input),
    listIssueWorklogs: (issueId: string, query?: PaginationQuery) =>
      issueWorklogsUseCase.list(issueId, query),
    updateIssueWorklog: (worklogId: string, input: UpdateWorklogInput) =>
      issueWorklogsUseCase.update(worklogId, input),
    deleteIssueWorklog: (worklogId: string) =>
      issueWorklogsUseCase.remove(worklogId),

    // Typed helpers phục vụ query filter / payload cho Issues
    queryProjectIssues: (projectId: string, query?: ListIssuesQuery) =>
      issueRepository.listIssues(projectId, query),
    patchIssue: (issueId: string, input: UpdateIssueInput) =>
      issueRepository.updateIssue(issueId, input),
    createProjectIssue: (projectId: string, input: CreateIssueInput) =>
      issueRepository.createIssue(projectId, input),
  },
  requestRegisterOtpUseCase: new RequestRegisterOtpUseCase(authRepository),
  verifyRegisterOtpUseCase: new VerifyRegisterOtpUseCase(authRepository),
  resendRegisterOtpUseCase: new ResendRegisterOtpUseCase(authRepository),
  completeRegistrationUseCase: new CompleteRegistrationUseCase(authRepository),
} as const;
