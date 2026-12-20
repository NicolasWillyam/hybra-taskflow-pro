"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { WorkItem, WorkItemStatus } from "@/domain/board/work-item";
import type { BoardColumnConfig } from "@/domain/board/board-column.entity";
import {
  CreateWorkItemUseCase,
  GetBoardUseCase,
  MoveWorkItemUseCase,
} from "@/application/board/board.use-cases";
import { InMemoryBoardRepository } from "@/infrastructure/board/in-memory-board.repository";

import { container } from "@/infrastructure/config/container";
import { safeApiErrorMessage } from "@/infrastructure/http/safe-api-error-message";
import type { IssueDetailData } from "@/presentation/components/board/IssueDetailModal";
import {
  buildIssueDetailFromWorkItem,
  mapModalStatusToWorkStatus,
  mapWorkStatusToModalStatus,
} from "@/presentation/components/board/board.mappers";
import {
  BoardDto,
  BoardFilterDto,
} from "@/infrastructure/board/http-board-column.repository";
import { DEFAULT_BOARD_COLUMNS_CONFIG } from "@/infrastructure/board/mock-board-column.repository";

const sharedWorkItemRepo = new InMemoryBoardRepository();

export function useProjectBoard(projectId: string) {
  const isMountedRef = useRef(true);

  const boardUseCases = useMemo(
    () => ({
      getBoard: new GetBoardUseCase(sharedWorkItemRepo),
      createItem: new CreateWorkItemUseCase(sharedWorkItemRepo),
      moveItem: new MoveWorkItemUseCase(sharedWorkItemRepo),
    }),
    [],
  );

  const [boards, setBoards] = useState<BoardDto[]>([]);
  const [activeBoardId, setActiveBoardId] = useState<string | null>(null);
  const [columns, setColumns] = useState<BoardColumnConfig[]>(
    DEFAULT_BOARD_COLUMNS_CONFIG,
  );
  const [filters, setFilters] = useState<BoardFilterDto[]>([]);
  const [activeFilterId, setActiveFilterId] = useState<string | null>(null);

  const [items, setItems] = useState<WorkItem[]>([]);
  const [issueDetailsMap, setIssueDetailsMap] = useState<
    Record<string, IssueDetailData>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<WorkItemStatus | null>(
    null,
  );
  const [dragOverItemId, setDragOverItemId] = useState<string | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const clearDragState = useCallback(() => {
    setDraggedItemId(null);
    setDragOverColumn(null);
    setDragOverItemId(null);
  }, []);

  const refresh = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  const loadFiltersForBoard = useCallback(async (boardId: string | null) => {
    if (!boardId) {
      if (isMountedRef.current) {
        setFilters([]);
        setActiveFilterId(null);
      }
      return;
    }

    try {
      const loadedFilters =
        await container.repositories.board.listFilters(boardId);
      if (!isMountedRef.current) return;
      setFilters(loadedFilters);
      const defaultFilter = loadedFilters.find((f) => f.isDefault) ?? null;
      setActiveFilterId(defaultFilter?.id ?? null);
    } catch {
      if (!isMountedRef.current) return;
      setFilters([]);
      setActiveFilterId(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const fetchBoardsSafe = async (): Promise<BoardDto[]> => {
      try {
        return await container.repositories.board.listBoards(projectId);
      } catch {
        return [];
      }
    };

    const fetchColumnsSafe = async (): Promise<BoardColumnConfig[]> => {
      try {
        return await container.repositories.board.getColumns(projectId);
      } catch {
        return DEFAULT_BOARD_COLUMNS_CONFIG;
      }
    };

    void Promise.all([
      boardUseCases.getBoard.execute(projectId),
      fetchColumnsSafe(),
      fetchBoardsSafe(),
    ])
      .then(async ([loadedItems, loadedCols, loadedBoards]) => {
        if (!active || !isMountedRef.current) return;

        setItems(loadedItems);
        setColumns(
          loadedCols.length > 0 ? loadedCols : DEFAULT_BOARD_COLUMNS_CONFIG,
        );
        setBoards(loadedBoards);

        const defaultBoard =
          loadedBoards.find((b) => b.isDefault) ?? loadedBoards[0] ?? null;
        const boardId = defaultBoard?.id ?? null;
        setActiveBoardId(boardId);
        await loadFiltersForBoard(boardId);

        if (!active || !isMountedRef.current) return;
        setIssueDetailsMap((prev) => {
          const next = { ...prev };
          loadedItems.forEach((item, index) => {
            if (!next[item.id]) {
              next[item.id] = buildIssueDetailFromWorkItem(item, index);
            }
          });
          return next;
        });
      })
      .catch((err: unknown) => {
        if (!active || !isMountedRef.current) return;
        setError(safeApiErrorMessage(err, "Could not load board."));
      })
      .finally(() => {
        if (active && isMountedRef.current) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [boardUseCases, loadFiltersForBoard, projectId, reloadNonce]);

  const selectBoard = useCallback(
    async (boardId: string) => {
      setActiveBoardId(boardId);
      await loadFiltersForBoard(boardId);
    },
    [loadFiltersForBoard],
  );

  const ensureDetail = useCallback((item: WorkItem, index: number) => {
    setIssueDetailsMap((prev) => {
      if (prev[item.id]) return prev;
      return {
        ...prev,
        [item.id]: buildIssueDetailFromWorkItem(item, index),
      };
    });
  }, []);

  const createIssue = useCallback(
    async (workStatus: WorkItemStatus, detail: IssueDetailData) => {
      const created = await boardUseCases.createItem.execute({
        projectId,
        title: detail.title,
        status: workStatus,
      });
      if (!isMountedRef.current) return created;

      const synced: IssueDetailData = { ...detail, id: created.id };
      setItems((prev) => [...prev, created]);
      setIssueDetailsMap((prev) => ({ ...prev, [created.id]: synced }));
      return created;
    },
    [boardUseCases, projectId],
  );

  const updateIssueDetail = useCallback(
    async (updated: IssueDetailData) => {
      const prevDetails = issueDetailsMap[updated.id];
      const prevItems = items;

      setIssueDetailsMap((prev) => ({ ...prev, [updated.id]: updated }));
      const current = items.find((i) => i.id === updated.id);
      if (!current) return;

      const targetStatus = mapModalStatusToWorkStatus(updated.status);
      if (current.status !== targetStatus) {
        try {
          const moved = await boardUseCases.moveItem.execute({
            itemId: updated.id,
            targetStatus,
          });
          if (!isMountedRef.current) return;
          setItems(
            moved.map((it) =>
              it.id === updated.id ? { ...it, title: updated.title } : it,
            ),
          );
        } catch (err: unknown) {
          if (!isMountedRef.current) return;
          setItems(prevItems);
          if (prevDetails) {
            setIssueDetailsMap((prev) => ({
              ...prev,
              [updated.id]: prevDetails,
            }));
          }
          setError(safeApiErrorMessage(err, "Could not move issue."));
        }
      } else if (current.title !== updated.title) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === updated.id ? { ...it, title: updated.title } : it,
          ),
        );
      }
    },
    [boardUseCases, issueDetailsMap, items],
  );

  const dropOnColumn = useCallback(
    async (targetStatus: WorkItemStatus) => {
      if (!draggedItemId) return;

      const movingId = draggedItemId;
      const prevItems = items;
      const prevDetail = issueDetailsMap[movingId];

      const colItems = items.filter((i) => i.status === targetStatus);
      const targetIndex = dragOverItemId
        ? Math.max(
            0,
            colItems.findIndex((i) => i.id === dragOverItemId),
          )
        : colItems.length;

      clearDragState();

      try {
        const updated = await boardUseCases.moveItem.execute({
          itemId: movingId,
          targetStatus,
          targetIndex,
        });
        if (!isMountedRef.current) return;

        setItems(updated);
        setIssueDetailsMap((prev) => {
          const existing = prev[movingId];
          if (!existing) return prev;
          return {
            ...prev,
            [movingId]: {
              ...existing,
              status: mapWorkStatusToModalStatus(targetStatus),
              updatedAgo: "Just now",
            },
          };
        });
      } catch (err: unknown) {
        if (!isMountedRef.current) return;
        setItems(prevItems);
        if (prevDetail) {
          setIssueDetailsMap((prev) => ({ ...prev, [movingId]: prevDetail }));
        }
        setError(safeApiErrorMessage(err, "Could not update card position."));
      }
    },
    [
      boardUseCases,
      clearDragState,
      dragOverItemId,
      draggedItemId,
      issueDetailsMap,
      items,
    ],
  );

  return {
    boardUseCases,
    boards,
    activeBoardId,
    selectBoard,
    columns,
    filters,
    activeFilterId,
    setActiveFilterId,
    items,
    issueDetailsMap,
    loading,
    error,
    refresh,
    clearDragState,
    draggedItemId,
    dragOverColumn,
    dragOverItemId,
    setDraggedItemId,
    setDragOverColumn,
    setDragOverItemId,
    ensureDetail,
    createIssue,
    updateIssueDetail,
    dropOnColumn,
  };
}
