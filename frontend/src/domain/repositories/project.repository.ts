import type { Project } from "@/domain/entities/project.entity";

export type ProjectTypeKey =
  | "SOFTWARE"
  | "BUSINESS"
  | "SERVICE_DESK"
  | (string & {});
export type ProjectStyle = "TEAM_MANAGED" | "COMPANY_MANAGED" | (string & {});
export type ProjectTemplateKey = "SCRUM" | "KANBAN" | "BASIC" | (string & {});
export type ProjectAccessLevel =
  | "OPEN"
  | "PRIVATE"
  | "RESTRICTED"
  | (string & {});
export type DefaultAssignee = "PROJECT_LEAD" | "UNASSIGNED" | (string & {});
export type ProjectMemberRole = "ADMIN" | "MEMBER" | "VIEWER" | (string & {});

export interface ProjectListOptions {
  offset?: number;
  limit?: number;
  search?: string;
}

export interface ProjectPage {
  items: Project[];
  total: number;
}

export interface CreateProjectInput {
  workspaceId: string;
  key: string;
  name: string;
  description?: string;
  projectTypeKey?: ProjectTypeKey;
  style?: ProjectStyle;
  templateKey?: ProjectTemplateKey;
  accessLevel?: ProjectAccessLevel;
  defaultAssignee?: DefaultAssignee;
  leadId?: string;
  url?: string;
  avatarUrl?: string;
}

export interface UpdateProjectInput {
  name?: string;
  description?: string;
  projectTypeKey?: ProjectTypeKey;
  leadId?: string;
  url?: string;
  avatarUrl?: string;
}

export interface AddProjectMemberInput {
  userId: string;
  role: ProjectMemberRole;
}

export interface UpdateProjectMemberRoleInput {
  role: ProjectMemberRole;
}

export interface ProjectRepository {
  getProjects(options?: ProjectListOptions): Promise<ProjectPage>;
  getProjectById(id: string): Promise<Project>;

  createProject(input: CreateProjectInput): Promise<Project>;
  updateProject(id: string, input: UpdateProjectInput): Promise<Project>;
  archiveProject(id: string): Promise<void>;
  restoreProject(id: string): Promise<void>;

  addProjectMember(id: string, input: AddProjectMemberInput): Promise<void>;
  updateProjectMemberRole(
    id: string,
    userId: string,
    input: UpdateProjectMemberRoleInput,
  ): Promise<void>;
  removeProjectMember(id: string, userId: string): Promise<void>;
}
