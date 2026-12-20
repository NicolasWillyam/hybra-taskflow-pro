import type { Project } from "@/domain/entities/project.entity";
import type {
  AddProjectMemberInput,
  CreateProjectInput,
  ProjectListOptions,
  ProjectPage,
  ProjectRepository,
  UpdateProjectInput,
  UpdateProjectMemberRoleInput,
} from "@/domain/repositories/project.repository";
import type { HttpClient } from "@/infrastructure/http/http-client";
import {
  ProjectMapper,
  type ProjectApiItem,
  type ProjectListApiResponse,
} from "@/infrastructure/mappers/project.mapper";

export class HttpProjectRepository implements ProjectRepository {
  constructor(private readonly http: HttpClient) {}

  async getProjects(options: ProjectListOptions = {}): Promise<ProjectPage> {
    const response = await this.http.get<ProjectListApiResponse>("/projects", {
      params: {
        offset: options.offset ?? 0,
        limit: options.limit ?? 20,
        search: options.search?.trim() || undefined,
      },
    });
    return {
      items: ProjectMapper.toDomainList(response),
      total: response.total,
    };
  }

  async getProjectById(id: string): Promise<Project> {
    const response = await this.http.get<ProjectApiItem>(
      `/projects/${encodeURIComponent(id)}`,
    );
    return ProjectMapper.toDomain(response);
  }

  async createProject(input: CreateProjectInput): Promise<Project> {
    const response = await this.http.post<ProjectApiItem>("/projects", input);
    return ProjectMapper.toDomain(response);
  }

  async updateProject(id: string, input: UpdateProjectInput): Promise<Project> {
    const response = await this.http.patch<ProjectApiItem>(
      `/projects/${encodeURIComponent(id)}`,
      input,
    );
    return ProjectMapper.toDomain(response);
  }

  async archiveProject(id: string): Promise<void> {
    await this.http.post<void>(`/projects/${encodeURIComponent(id)}/archive`);
  }

  async restoreProject(id: string): Promise<void> {
    await this.http.post<void>(`/projects/${encodeURIComponent(id)}/restore`);
  }

  async addProjectMember(
    id: string,
    input: AddProjectMemberInput,
  ): Promise<void> {
    await this.http.post<void>(
      `/projects/${encodeURIComponent(id)}/members`,
      input,
    );
  }

  async updateProjectMemberRole(
    id: string,
    userId: string,
    input: UpdateProjectMemberRoleInput,
  ): Promise<void> {
    await this.http.patch<void>(
      `/projects/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`,
      input,
    );
  }

  async removeProjectMember(id: string, userId: string): Promise<void> {
    await this.http.delete<void>(
      `/projects/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`,
    );
  }
}
