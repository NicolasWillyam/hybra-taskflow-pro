import type {
  WorkspacePage,
  WorkspaceRepository,
} from "@/domain/repositories/workspace.repository";
import type { HttpClient } from "@/infrastructure/http/http-client";
import {
  WorkspaceMapper,
  type WorkspaceApiResource,
  type WorkspaceListApiResponse,
} from "@/infrastructure/mappers/workspace.mapper";

export class HttpWorkspaceRepository implements WorkspaceRepository {
  constructor(private readonly http: HttpClient) {}

  async list(input: { offset: number; limit: number }): Promise<WorkspacePage> {
    const response = await this.http.get<WorkspaceListApiResponse>(
      "/workspaces",
      {
        params: input,
      },
    );
    const items = WorkspaceMapper.toDomainList(response);
    return {
      items,
      total: response.total,
    };
  }

  async getById(workspaceId: string) {
    const response = await this.http.get<WorkspaceApiResource>(
      `/workspaces/${workspaceId}`,
    );

    console.log(response);
    return WorkspaceMapper.toDomain(response);
  }

  async create(input: { name: string }) {
    const response = await this.http.post<WorkspaceApiResource>(
      "/workspaces",
      input,
    );
    return WorkspaceMapper.toDomain(response);
  }

  async update(workspaceId: string, input: { name: string }) {
    const response = await this.http.patch<WorkspaceApiResource>(
      `/workspaces/${workspaceId}`,
      input,
    );
    return WorkspaceMapper.toDomain(response);
  }

  async archive(workspaceId: string) {
    const response = await this.http.post<WorkspaceApiResource>(
      `/workspaces/${workspaceId}/archive`,
    );
    return WorkspaceMapper.toDomain(response);
  }
}
