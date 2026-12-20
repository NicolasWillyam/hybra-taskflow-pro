import type { Workspace } from "@/domain/entities/workspace.entity";

export interface WorkspaceProps {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  status: "ACTIVE" | "ARCHIVED";
  createdAt?: string;
  updatedAt?: string;
}

export interface WorkspaceApiResource extends Partial<WorkspaceProps> {
  props?: Partial<WorkspaceProps>;
}

export interface WorkspaceListApiResponse {
  items: WorkspaceApiResource[];
  total: number;
}

export class WorkspaceMapper {
  static toDomain(resource: WorkspaceApiResource): Workspace {
    const raw = resource?.props ?? resource ?? {};
    const now = new Date(0).toISOString();

    return {
      id: raw.id ?? "",
      ownerId: raw.ownerId ?? "",
      name: raw.name ?? "",
      slug: raw.slug ?? "",
      status: raw.status ?? "ACTIVE",
      createdAt: raw.createdAt ?? now,
      updatedAt: raw.updatedAt ?? raw.createdAt ?? now,
    } as Workspace;
  }

  static toDomainList(response: WorkspaceListApiResponse): Workspace[] {
    const items = Array.isArray(response?.items) ? response.items : [];
    return items.map((item) => WorkspaceMapper.toDomain(item));
  }
}
