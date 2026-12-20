"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronUp,
  GripVertical,
  MoreHorizontal,
  Plus,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { BoardColumnConfig } from "@/domain/board/board-column.entity";
import type { WorkItem, WorkItemStatus } from "@/domain/board/work-item";
import { container } from "@/infrastructure/config/container";
import { safeApiErrorMessage } from "@/infrastructure/http/safe-api-error-message";
import { cn } from "@/lib/utils";
import type {
  IssueDetailData,
  IssueStatusOption,
} from "@/presentation/components/board/IssueDetailModal";
import { buildIssueDetailFromWorkItem } from "@/presentation/components/board/board.mappers";

interface BoardColumnApiItem {
  id: string;
  boardId?: string;
  name?: string;
  label?: string;
  key?: string;
  statusId?: string;
  statusCategory?: string;
  position?: number;
  order?: number;
  wipLimit?: number | null;
  accentColor?: string;
}

type BoardWorkItem = WorkItem & {
  statusId?: string | null;
  statusCategory?: string | null;
};

interface ResolvedBoardColumn extends Omit<BoardColumnConfig, "key"> {
  key: string;
  statusId?: string;
  statusCategory?: string;
}

interface OptimisticIssueState {
  statusId?: string;
  statusCategory?: string;
}

interface ProjectBoardViewProps {
  projectId?: string | null;
  boardId?: string | null;
  columns?: BoardColumnConfig[];
  items: BoardWorkItem[];
  issueDetailsMap: Record<string, IssueDetailData>;
  draggedItemId: string | null;
  dragOverColumn: WorkItemStatus | null;
  dragOverItemId: string | null;
  onDragStartItem: (id: string) => void;
  onDragOverColumn: (col: WorkItemStatus | null) => void;
  onDragOverItem: (id: string | null) => void;
  onDragEnd: () => void;
  onDropColumn: (col: WorkItemStatus) => void | Promise<void>;
  onTransitionIssue?: (
    issueId: string,
    targetStatus: WorkItemStatus,
    statusId?: string,
  ) => void | Promise<void>;
  onOpenCreate: (status: WorkItemStatus) => void;
  onOpenIssue: (item: WorkItem, index: number) => void;
}

const COLUMN_BADGE_STYLES = [
  "bg-[#EBECF0] text-[#42526E]",
  "bg-[#E9F2FF] text-[#0052CC]",
  "bg-[#E3FCEF] text-[#006644]",
  "bg-[#EAE6FF] text-[#5243AA]",
];

const DEBUG_BOARD = true;

function logBoardDebug(event: string, payload?: unknown) {
  if (!DEBUG_BOARD) return;
  console.log(`[ProjectBoardView] ${event}`, payload ?? "");
}

function normalizeStatusCategory(value?: string | null): string | null {
  if (!value) return null;
  const normalized = value
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
  if (normalized === "TODO") return "TO_DO";
  return normalized;
}

function inferCategoryFromColumnName(name: string): string | undefined {
  const normalized = name.trim().toLowerCase();
  if (normalized.includes("done") || normalized.includes("complete")) {
    return "DONE";
  }
  if (normalized.includes("progress") || normalized.includes("review")) {
    return "IN_PROGRESS";
  }
  if (
    normalized.includes("todo") ||
    normalized.includes("to do") ||
    normalized.includes("backlog")
  ) {
    return "TO_DO";
  }
  return undefined;
}

function mapColumnConfig(
  col: BoardColumnApiItem | BoardColumnConfig,
  index: number,
): ResolvedBoardColumn {
  const raw = col as BoardColumnApiItem;
  const label = (raw.name || raw.label || `Column ${index + 1}`).trim();
  const statusCategory =
    normalizeStatusCategory(
      raw.statusCategory ?? inferCategoryFromColumnName(label),
    ) ?? undefined;

  return {
    id: raw.id,
    key: raw.statusId ?? statusCategory ?? String(raw.key ?? raw.id),
    label: label.toUpperCase(),
    statusId: raw.statusId,
    statusCategory,
    wipLimit: raw.wipLimit ?? null,
    accentColor:
      raw.accentColor ??
      COLUMN_BADGE_STYLES[index % COLUMN_BADGE_STYLES.length],
    order:
      typeof raw.position === "number"
        ? raw.position
        : typeof raw.order === "number"
          ? raw.order
          : index,
  };
}

function getItemStatusMeta(
  item: BoardWorkItem,
  detail?: IssueDetailData,
  optimistic?: OptimisticIssueState,
) {
  const itemExt = item as BoardWorkItem & {
    raw?: { statusId?: string | null; statusCategory?: string | null };
  };
  const detailExt = detail as
    | (IssueDetailData & {
        statusId?: string | null;
        statusCategory?: string | null;
      })
    | undefined;

  const statusId =
    optimistic?.statusId ??
    itemExt.statusId ??
    itemExt.raw?.statusId ??
    detailExt?.statusId ??
    undefined;

  const statusCategory = normalizeStatusCategory(
    optimistic?.statusCategory ??
      itemExt.statusCategory ??
      itemExt.raw?.statusCategory ??
      detailExt?.statusCategory ??
      null,
  );

  return {
    statusId,
    statusCategory,
  };
}

function resolveLegacyCallbackStatus(
  col: ResolvedBoardColumn,
  fallbackItemStatus?: WorkItemStatus,
): WorkItemStatus {
  const category = normalizeStatusCategory(col.statusCategory);
  if (category === "DONE") return "DONE";
  if (category === "IN_PROGRESS") return "IN_PROGRESS";
  if (category === "TO_DO") return "TODO";
  return fallbackItemStatus ?? "TODO";
}

export function ProjectBoardView({
  projectId,
  boardId,
  columns,
  items,
  issueDetailsMap,
  draggedItemId,
  dragOverColumn,
  dragOverItemId,
  onDragStartItem,
  onDragOverColumn,
  onDragOverItem,
  onDragEnd,
  onDropColumn,
  onTransitionIssue,
  onOpenCreate,
  onOpenIssue,
}: ProjectBoardViewProps) {
  const [apiColumns, setApiColumns] = useState<ResolvedBoardColumn[]>([]);
  const [loadingColumns, setLoadingColumns] = useState(false);
  const [columnError, setColumnError] = useState<string | null>(null);
  const [dragOverColumnId, setDragOverColumnId] = useState<string | null>(null);
  const [optimisticMap, setOptimisticMap] = useState<
    Record<string, OptimisticIssueState>
  >({});

  const columnLookupId = projectId || boardId || null;

  useEffect(() => {
    if (columns && columns.length > 0) {
      setApiColumns([]);
      return;
    }

    if (!columnLookupId) {
      logBoardDebug("skip getBoardColumns: projectId and boardId are empty", {
        projectId,
        boardId,
      });
      setApiColumns([]);
      return;
    }

    let cancelled = false;
    setLoadingColumns(true);
    setColumnError(null);

    const loadColumns = async () => {
      logBoardDebug("getBoardColumns request", {
        projectId,
        boardId,
        columnLookupId,
      });
      const rawRes = (await container.useCases.getBoardColumns(
        columnLookupId,
      )) as unknown;
      logBoardDebug("getBoardColumns raw response", rawRes);

      const rawList = Array.isArray(rawRes)
        ? rawRes
        : Array.isArray((rawRes as { items?: unknown[] })?.items)
          ? (rawRes as { items: BoardColumnApiItem[] }).items
          : Array.isArray((rawRes as { data?: unknown[] })?.data)
            ? (rawRes as { data: BoardColumnApiItem[] }).data
            : [];

      return rawList
        .map((col, idx) => mapColumnConfig(col as BoardColumnApiItem, idx))
        .sort((a, b) => a.order - b.order);
    };

    void loadColumns()
      .then((mapped) => {
        if (cancelled) return;
        logBoardDebug("apiColumns mapped", mapped);
        setApiColumns(mapped);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = safeApiErrorMessage(err, "Failed to load columns.");
        logBoardDebug("getBoardColumns error", { err, msg });
        setColumnError(msg);
        setApiColumns([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingColumns(false);
      });

    return () => {
      cancelled = true;
    };
  }, [columnLookupId, columns, projectId, boardId]);

  useEffect(() => {
    setOptimisticMap((prev) => {
      if (Object.keys(prev).length === 0) return prev;
      const next = { ...prev };
      for (const item of items) {
        const opt = next[item.id];
        if (!opt) continue;
        const meta = getItemStatusMeta(item, issueDetailsMap[item.id]);
        const matchedById = opt.statusId && meta.statusId === opt.statusId;
        const matchedByCategory =
          opt.statusCategory && meta.statusCategory === opt.statusCategory;
        if (matchedById || matchedByCategory) {
          delete next[item.id];
        }
      }
      return next;
    });
  }, [items, issueDetailsMap]);

  const renderedColumns = useMemo<ResolvedBoardColumn[]>(() => {
    if (columns && columns.length > 0) {
      return columns
        .map((col, idx) => mapColumnConfig(col, idx))
        .sort((a, b) => a.order - b.order);
    }
    return apiColumns;
  }, [apiColumns, columns]);

  const inferredStatusIdByCategory = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      const cat = normalizeStatusCategory(item.statusCategory);
      if (cat && item.statusId && !map.has(cat)) {
        map.set(cat, item.statusId);
      }
    }
    return map;
  }, [items]);

  const itemsByColumnId = useMemo(() => {
    const buckets = new Map<string, BoardWorkItem[]>();
    const columnsByStatusId = new Map<string, ResolvedBoardColumn>();
    const columnsByCategory = new Map<string, ResolvedBoardColumn>();

    for (const col of renderedColumns) {
      buckets.set(col.id, []);
      if (col.statusId) {
        columnsByStatusId.set(col.statusId, col);
      }
      const normalizedCat = normalizeStatusCategory(col.statusCategory);
      if (normalizedCat && !columnsByCategory.has(normalizedCat)) {
        columnsByCategory.set(normalizedCat, col);
      }
    }

    for (const item of items) {
      const meta = getItemStatusMeta(
        item,
        issueDetailsMap[item.id],
        optimisticMap[item.id],
      );

      let matchedCol = meta.statusId
        ? columnsByStatusId.get(meta.statusId)
        : undefined;

      if (!matchedCol && meta.statusCategory) {
        matchedCol = columnsByCategory.get(meta.statusCategory);
      }

      if (!matchedCol && item.status) {
        const itemStatusCat = normalizeStatusCategory(item.status);
        if (itemStatusCat) {
          matchedCol = columnsByCategory.get(itemStatusCat);
        }
      }

      if (matchedCol) {
        buckets.get(matchedCol.id)?.push(item);
      }
    }

    return buckets;
  }, [items, issueDetailsMap, optimisticMap, renderedColumns]);

  const gridColsClass = useMemo(() => {
    const count = renderedColumns.length;
    if (count <= 1) return "grid-cols-1";
    if (count === 2) return "grid-cols-1 md:grid-cols-2";
    if (count === 3) return "grid-cols-1 md:grid-cols-3";
    return "grid-cols-1 md:grid-cols-2 xl:grid-cols-4";
  }, [renderedColumns.length]);

  const handleDropOnColumn = async (col: ResolvedBoardColumn) => {
    const movingId = draggedItemId;
    const callbackStatus = resolveLegacyCallbackStatus(col);
    const normalizedTargetCat = normalizeStatusCategory(col.statusCategory);
    const resolvedStatusId =
      col.statusId ??
      (normalizedTargetCat
        ? inferredStatusIdByCategory.get(normalizedTargetCat)
        : undefined);

    setDragOverColumnId(null);
    onDragOverColumn(null);
    onDragOverItem(null);
    onDragEnd();

    if (!movingId) {
      await onDropColumn(callbackStatus);
      return;
    }

    const currentItem = items.find((i) => i.id === movingId);
    if (!currentItem) return;

    const prevMeta = getItemStatusMeta(
      currentItem,
      issueDetailsMap[movingId],
      optimisticMap[movingId],
    );

    const alreadyInCol = resolvedStatusId
      ? prevMeta.statusId === resolvedStatusId
      : Boolean(
          normalizedTargetCat &&
          prevMeta.statusCategory === normalizedTargetCat,
        );

    if (alreadyInCol) {
      logBoardDebug("drop skipped: issue already in target column", {
        movingId,
        targetColumnId: col.id,
        resolvedStatusId,
      });
      return;
    }

    const nextOptimistic: OptimisticIssueState = {
      statusId: resolvedStatusId,
      statusCategory: normalizedTargetCat ?? undefined,
    };

    setOptimisticMap((prev) => ({
      ...prev,
      [movingId]: nextOptimistic,
    }));

    if (onTransitionIssue) {
      await onTransitionIssue(movingId, callbackStatus, resolvedStatusId);
    } else {
      await onDropColumn(callbackStatus);
    }
  };

  return (
    <>
      {columnError && (
        <div className="mt-3 rounded-[3px] border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
          Columns API error: {columnError}
        </div>
      )}

      {loadingColumns && renderedColumns.length === 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[0, 1, 2].map((skeleton) => (
            <div
              key={skeleton}
              className="h-44 animate-pulse rounded-[6px] bg-[#F7F8F9] p-3"
            />
          ))}
        </div>
      ) : renderedColumns.length === 0 ? (
        <div className="mt-4 rounded-[6px] border border-dashed border-slate-300 bg-[#F7F8F9] p-6 text-center text-sm text-slate-600">
          No columns returned for this board.
        </div>
      ) : (
        <div className={cn("mt-4 grid gap-4", gridColsClass)}>
          {renderedColumns.map((col, colIndex) => {
            const colItems = itemsByColumnId.get(col.id) ?? [];
            const callbackStatus = resolveLegacyCallbackStatus(col);
            const isColTarget =
              dragOverColumnId === col.id ||
              (dragOverColumnId === null && dragOverColumn === callbackStatus);
            const badgeStyle = col.accentColor?.startsWith("bg-")
              ? col.accentColor
              : COLUMN_BADGE_STYLES[colIndex % COLUMN_BADGE_STYLES.length];

            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverColumnId !== col.id) setDragOverColumnId(col.id);
                  if (dragOverColumn !== callbackStatus) {
                    onDragOverColumn(callbackStatus);
                  }
                }}
                onDragLeave={() => {
                  if (dragOverColumnId === col.id) setDragOverColumnId(null);
                  if (dragOverColumn === callbackStatus) {
                    onDragOverColumn(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleDropOnColumn(col);
                }}
                className={cn(
                  "flex min-h-[140px] flex-col justify-between rounded-[6px] bg-[#F7F8F9] p-3 transition-all duration-150",
                  isColTarget &&
                    "bg-[#E9F2FF]/60 ring-2 ring-[#2684FF]/60 ring-inset",
                )}
              >
                <div>
                  <div className="flex items-center justify-between px-0.5">
                    <div className="flex items-center gap-2">
                      <GripVertical className="h-4 w-4 text-slate-400" />
                      <Badge
                        variant="secondary"
                        className={cn(
                          "rounded-[3px] px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase",
                          badgeStyle,
                        )}
                      >
                        {col.label}
                      </Badge>
                      <span className="text-[13px] font-medium text-slate-600">
                        {colItems.length}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      className="text-slate-600"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </div>

                  {colItems.length > 0 && (
                    <div className="mt-3 space-y-2.5">
                      {colItems.map((task, idx) => {
                        const isDragging = draggedItemId === task.id;
                        const isDropTarget = dragOverItemId === task.id;
                        const baseDetail =
                          issueDetailsMap[task.id] ??
                          buildIssueDetailFromWorkItem(task, idx);
                        const detail: IssueDetailData = {
                          ...baseDetail,
                          status: col.label as IssueStatusOption,
                        };

                        return (
                          <div
                            key={task.id}
                            draggable
                            onClick={() => onOpenIssue(task, idx)}
                            onDragStart={() => onDragStartItem(task.id)}
                            onDragOver={(e) => {
                              e.preventDefault();
                              if (dragOverItemId !== task.id) {
                                onDragOverItem(task.id);
                              }
                            }}
                            onDragEnd={onDragEnd}
                            className={cn(
                              "group/card flex cursor-pointer flex-col gap-3 rounded-[6px] border border-slate-200/90 bg-white p-3.5 shadow-2xs transition-all duration-150 active:cursor-grabbing",
                              "hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm",
                              isDragging && "scale-[0.98] opacity-40",
                              isDropTarget &&
                                !isDragging &&
                                "border-t-2 border-t-[#2684FF]",
                            )}
                          >
                            <p className="text-[14px] leading-snug font-medium text-slate-800 group-hover/card:text-[#0052CC]">
                              {task.title}
                            </p>

                            <div>
                              <span className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#F1F2F4] px-2 py-1 text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                                <CalendarDays className="h-3.5 w-3.5 text-slate-500" />
                                {detail.dueDate ?? "25 OCT"}
                              </span>
                            </div>

                            <div className="flex items-center justify-between pt-0.5">
                              <div className="flex items-center gap-2">
                                <span className="flex h-4 w-4 items-center justify-center rounded-[3px] bg-[#4C9AFF] text-white">
                                  <Check className="h-3 w-3 stroke-[3]" />
                                </span>
                                <span className="text-[12px] font-medium text-slate-600">
                                  {detail.key}
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <ChevronUp className="h-4 w-4 stroke-[2.5] text-orange-500" />
                                <Avatar className="h-6 w-6">
                                  <AvatarFallback className="bg-[#172B4D] text-[10px] font-semibold text-white">
                                    {detail.assignee
                                      ? detail.assignee
                                          .split(" ")
                                          .map((p) => p[0])
                                          .join("")
                                      : "CS"}
                                  </AvatarFallback>
                                </Avatar>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenCreate(callbackStatus)}
                  className="mt-3 flex w-full cursor-pointer items-center gap-2 rounded-[3px] px-1.5 py-1.5 text-left text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-200/60 hover:text-slate-900"
                >
                  <Plus className="h-4 w-4 text-slate-600" />
                  Create
                </button>
              </div>
            );
          })}
        </div>
      )}

      {items.length === 0 && !loadingColumns && (
        <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            Visualize your work with a board
          </h2>
          <p className="mt-1 max-w-md text-[13px] text-slate-600">
            Track, organize and prioritize your team&apos;s work. Get started by
            creating an item for your team.
          </p>
          <Button
            type="button"
            onClick={() => onOpenCreate("TODO")}
            className="mt-4 bg-[#42526E] hover:bg-[#253858]"
          >
            Create an item
          </Button>
        </div>
      )}
    </>
  );
}
