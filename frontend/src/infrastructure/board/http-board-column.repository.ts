import type { BoardColumnConfig } from "@/domain/board/board-column.entity";
import type { IBoardColumnRepository } from "@/domain/board/board-column.repository";

import type { HttpClient } from "../http/http-client";
import { DEFAULT_BOARD_COLUMNS_CONFIG } from "./mock-board-column.repository";

export interface BoardDto {
  id: string;
  projectId?: string;
  name: string;
  type?: "SCRUM" | "KANBAN" | string;
  description?: string;
  isDefault?: boolean;
}

export interface CreateBoardInput {
  name: string;
  type?: "SCRUM" | "KANBAN";
  description?: string;
  isDefault?: boolean;
}

export interface UpdateBoardInput {
  name?: string;
  description?: string;
  isDefault?: boolean;
}

export interface BoardColumnDto {
  id: string;
  boardId: string;
  name: string;
  statusId?: string;
  position?: number;
}

export interface BoardFilterConditionDto {
  field: string;
  operator: string;
  value: unknown;
}

export interface BoardFilterDto {
  id: string;
  boardId?: string;
  name: string;
  query?: {
    match?: "ALL" | "ANY";
    conditions?: BoardFilterConditionDto[];
  };
  isDefault?: boolean;
}

export interface UpsertBoardFilterInput {
  name: string;
  query: {
    match: "ALL" | "ANY";
    conditions: BoardFilterConditionDto[];
  };
  isDefault?: boolean;
}

const ACCENT_PALETTE = ["#6B778C", "#0052CC", "#6554C0", "#00875A", "#FF991F"];
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function unwrapList<T>(data: T[] | { items?: T[]; data?: T[] } | null): T[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.items)) return data.items;
  if (Array.isArray(data.data)) return data.data;
  return [];
}

export interface BoardColumnConfigWithMeta extends BoardColumnConfig {
  statusId?: string | null;
}

export class HttpBoardRepository implements IBoardColumnRepository {
  private readonly boardIdByProject = new Map<string, string>();
  private readonly columnMetaByProject = new Map<
    string,
    Map<string, { statusId?: string }>
  >();

  constructor(private readonly http: HttpClient) {}

  private storageKey(projectId: string) {
    return `jira-clone:board-columns:${projectId}`;
  }

  private boardStorageKey(projectId: string) {
    return `jira-clone:default-board-id:${projectId}`;
  }

  private readLocal(projectId: string): BoardColumnConfig[] | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(this.storageKey(projectId));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as BoardColumnConfig[];
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
    } catch {
      return null;
    }
  }

  private writeLocal(projectId: string, columns: BoardColumnConfig[]) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        this.storageKey(projectId),
        JSON.stringify(columns),
      );
    } catch {
      // Ignore storage errors
    }
  }

  // --- Boards ---
  async listBoards(projectId: string): Promise<BoardDto[]> {
    const res = await this.http.get<
      BoardDto[] | { items?: BoardDto[]; data?: BoardDto[] }
    >(`/projects/${encodeURIComponent(projectId)}/boards`);
    return unwrapList(res);
  }

  async getBoard(boardId: string): Promise<BoardDto> {
    return this.http.get<BoardDto>(`/boards/${encodeURIComponent(boardId)}`);
  }

  async createBoard(
    projectId: string,
    input: CreateBoardInput,
  ): Promise<BoardDto> {
    return this.http.post<BoardDto>(
      `/projects/${encodeURIComponent(projectId)}/boards`,
      {
        type: "SCRUM",
        isDefault: true,
        ...input,
      },
    );
  }

  async updateBoard(
    boardId: string,
    input: UpdateBoardInput,
  ): Promise<BoardDto> {
    return this.http.patch<BoardDto>(
      `/boards/${encodeURIComponent(boardId)}`,
      input,
    );
  }

  async deleteBoard(boardId: string): Promise<void> {
    await this.http.delete(`/boards/${encodeURIComponent(boardId)}`);
  }

  // --- Board ID resolution ---
  private async resolveBoardId(projectId: string): Promise<string | null> {
    const cached = this.boardIdByProject.get(projectId);
    if (cached) return cached;

    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem(
        this.boardStorageKey(projectId),
      );
      if (stored) {
        this.boardIdByProject.set(projectId, stored);
        return stored;
      }
    }

    const boards = await this.listBoards(projectId);
    const target = boards.find((b) => b.isDefault) ?? boards[0];
    if (target?.id) {
      this.boardIdByProject.set(projectId, target.id);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(this.boardStorageKey(projectId), target.id);
      }
      return target.id;
    }
    return null;
  }

  private async ensureBoardId(projectId: string): Promise<string> {
    const existing = await this.resolveBoardId(projectId);
    if (existing) return existing;

    const created = await this.createBoard(projectId, {
      name: "Main Board",
      type: "SCRUM",
      description: "Default project board",
      isDefault: true,
    });
    this.boardIdByProject.set(projectId, created.id);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(this.boardStorageKey(projectId), created.id);
    }
    return created.id;
  }

  async getColumns(projectId: string): Promise<BoardColumnConfig[]> {
    const local = this.readLocal(projectId);

    try {
      const resolvedBoardId =
        (await this.resolveBoardId(projectId)) ?? projectId;

      console.log("resolvedBoardId :", resolvedBoardId);
      if (!resolvedBoardId) return local ?? [];

      const raw = await this.http.get<
        BoardColumnDto[] | { items?: BoardColumnDto[]; data?: BoardColumnDto[] }
      >(`/boards/${encodeURIComponent(resolvedBoardId)}/columns`);

      const cols = unwrapList(raw);
      if (cols.length === 0) return local ?? [];

      const sorted = [...cols].sort(
        (a, b) => (a.position ?? 0) - (b.position ?? 0),
      ) as unknown as BoardColumnConfig[];

      this.writeLocal(projectId, sorted);

      console.log(sorted);
      return sorted;
    } catch (err) {
      console.error("[HttpBoardColumnRepository.getColumns] error:", err);
      return local ?? [];
    }
  }

  async saveColumns(
    projectId: string,
    columns: BoardColumnConfig[],
  ): Promise<BoardColumnConfig[]> {
    const normalized = columns.map((col, idx) => ({ ...col, order: idx }));
    this.writeLocal(projectId, normalized);

    const boardId = await this.ensureBoardId(projectId);
    const existingRaw = await this.http.get<
      BoardColumnDto[] | { items?: BoardColumnDto[]; data?: BoardColumnDto[] }
    >(`/boards/${encodeURIComponent(boardId)}/columns`);
    const existingCols = unwrapList(existingRaw);

    const existingById = new Map(existingCols.map((c) => [c.id, c]));
    const metaMap = this.columnMetaByProject.get(projectId) ?? new Map();
    const desiredIds = new Set(
      normalized.map((c) => c.id).filter((id) => UUID_REGEX.test(id)),
    );

    for (const existing of existingCols) {
      if (!desiredIds.has(existing.id)) {
        await this.http.delete(
          `/boards/${encodeURIComponent(boardId)}/columns/${encodeURIComponent(existing.id)}`,
        );
      }
    }

    const finalConfigs: BoardColumnConfig[] = [];
    for (let i = 0; i < normalized.length; i++) {
      const col = normalized[i];
      const name = (col.label || col.key).trim();

      if (UUID_REGEX.test(col.id) && existingById.has(col.id)) {
        const current = existingById.get(col.id)!;
        if (current.name !== name) {
          await this.http.patch(
            `/boards/${encodeURIComponent(boardId)}/columns/${encodeURIComponent(col.id)}`,
            {
              name,
              ...(current.statusId ? { statusId: current.statusId } : {}),
            },
          );
        }
        finalConfigs.push({ ...col, order: i });
      } else {
        const statusId =
          metaMap.get(col.id)?.statusId ?? existingCols[0]?.statusId;
        const created = await this.http.post<BoardColumnDto>(
          `/boards/${encodeURIComponent(boardId)}/columns`,
          {
            name,
            ...(statusId ? { statusId } : {}),
            position: (i + 1) * 1000,
          },
        );
        metaMap.set(created.id, { statusId: created.statusId });
        finalConfigs.push({ ...col, id: created.id, order: i });
      }
    }

    this.columnMetaByProject.set(projectId, metaMap);

    const reorderIds = finalConfigs
      .map((c) => c.id)
      .filter((id) => UUID_REGEX.test(id));
    if (reorderIds.length > 0) {
      await this.http.patch(
        `/boards/${encodeURIComponent(boardId)}/columns/reorder`,
        { ids: reorderIds },
      );
    }

    this.writeLocal(projectId, finalConfigs);
    return finalConfigs;
  }

  // --- Filters ---
  async listFilters(boardId: string): Promise<BoardFilterDto[]> {
    const res = await this.http.get<
      BoardFilterDto[] | { items?: BoardFilterDto[]; data?: BoardFilterDto[] }
    >(`/boards/${encodeURIComponent(boardId)}/filters`);
    return unwrapList(res);
  }

  async createFilter(
    boardId: string,
    input: UpsertBoardFilterInput,
  ): Promise<BoardFilterDto> {
    return this.http.post<BoardFilterDto>(
      `/boards/${encodeURIComponent(boardId)}/filters`,
      input,
    );
  }

  async updateFilter(
    boardId: string,
    filterId: string,
    input: Partial<UpsertBoardFilterInput>,
  ): Promise<BoardFilterDto> {
    return this.http.patch<BoardFilterDto>(
      `/boards/${encodeURIComponent(boardId)}/filters/${encodeURIComponent(filterId)}`,
      input,
    );
  }

  async deleteFilter(boardId: string, filterId: string): Promise<void> {
    await this.http.delete(
      `/boards/${encodeURIComponent(boardId)}/filters/${encodeURIComponent(filterId)}`,
    );
  }
}
