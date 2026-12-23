"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  BarChart3,
  Calendar,
  FileSpreadsheet,
  FileText,
  GanttChartSquare,
  GitPullRequestDraft,
  Kanban,
  List,
  ListFilter,
  ListTodo,
  MoreHorizontal,
  Paperclip,
  Pin,
  Search,
  Share2,
  UserPlus,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { WorkItem, WorkItemStatus } from "@/domain/board/work-item";
import { cn } from "@/lib/utils";
import { container } from "@/infrastructure/config/container";
import type { IssueDto } from "@/infrastructure/repositories/http-issue.repository";
import { useProjectBoard } from "@/presentation/hooks/useProjectBoard";
import { formatProjectTitle } from "@/presentation/components/board/board.mappers";
import { ProjectBoardView } from "@/presentation/components/board/ProjectBoardView";
import { CreateIssueModal } from "@/presentation/components/board/CreateIssueModal";
import {
  buildListRowsFromDetails,
  ProjectListView,
} from "@/presentation/components/board/ProjectListView";
import { ProjectCalendarView } from "@/presentation/components/board/ProjectCalendarView";
import { ProjectTimelineView } from "@/presentation/components/board/ProjectTimelineView";
import { ProjectApprovalsView } from "@/presentation/components/board/ProjectApprovalsView";
import { ProjectAttachmentsView } from "@/presentation/components/board/ProjectAttachmentsView";
import { ProjectPagesView } from "@/presentation/components/board/ProjectPagesView";
import { ProjectFormsView } from "@/presentation/components/board/ProjectFormsView";
import { ProjectIssuesHybridView } from "@/presentation/components/board/ProjectIssuesHybridView";
import { ProjectSummaryView } from "@/presentation/components/board/ProjectSummaryView";
import { QuickstartDrawer } from "@/presentation/components/workspace/QuickstartDrawer";
import { IssueDetailData } from "../issue-detail/issue-detail.types";
import { IssueDetailModal } from "../issue-detail/IssueDetailModal";

export type ProjectTabName =
  | "Summary"
  | "Board"
  | "List"
  | "Calendar"
  | "Timeline"
  | "Approvals"
  | "Forms"
  | "Pages"
  | "Attachments"
  | "Issues";

export const PROJECT_TABS: ReadonlyArray<{
  name: ProjectTabName;
  slug: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { name: "Summary", slug: "summary", icon: BarChart3 },
  { name: "Board", slug: "board", icon: Kanban },
  { name: "List", slug: "list", icon: List },
  { name: "Calendar", slug: "calendar", icon: Calendar },
  { name: "Timeline", slug: "timeline", icon: GanttChartSquare },
  { name: "Approvals", slug: "approvals", icon: GitPullRequestDraft },
  { name: "Forms", slug: "forms", icon: FileSpreadsheet },
  { name: "Pages", slug: "pages", icon: FileText },
  { name: "Attachments", slug: "attachments", icon: Paperclip },
  { name: "Issues", slug: "issues", icon: ListTodo },
];

interface ProjectApiResponse {
  id: string;
  key?: string;
  name?: string;
  description?: string | null;
}

interface BoardApiItem {
  id: string;
  isDefault?: boolean;
}

interface CurrentUserApi {
  id: string;
  username?: string;
  email?: string;
}

type ExtendedIssueDto = IssueDto & {
  statusId?: string | null;
  statusName?: string | null;
  statusCategory?: string | null;
  assigneeId?: string | null;
  reporterId?: string | null;
};

type ExtendedWorkItem = WorkItem & {
  key?: string | null;
  statusId?: string | null;
  statusCategory?: string | null;
};

function unwrapProject(raw: unknown): ProjectApiResponse | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (obj.data && typeof obj.data === "object") {
    return obj.data as ProjectApiResponse;
  }
  return obj as ProjectApiResponse;
}

function unwrapBoards(raw: unknown): BoardApiItem[] {
  if (Array.isArray(raw)) return raw as BoardApiItem[];
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.items)) return obj.items as BoardApiItem[];
    if (Array.isArray(obj.data)) return obj.data as BoardApiItem[];
  }
  return [];
}

function normalizeCategory(value?: string | null): string {
  if (!value) return "";
  return value
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
}

function categoryToWorkItemStatus(category?: string | null): WorkItemStatus {
  const normalized = normalizeCategory(category);
  if (normalized === "DONE") return "DONE";
  if (normalized === "IN_PROGRESS") return "IN_PROGRESS";
  return "TODO";
}

function mapIssueDtoToWorkItem(
  dto: ExtendedIssueDto,
  index: number,
): ExtendedWorkItem {
  return {
    id: dto.id,
    projectId: dto.projectId,
    key: dto.key ?? null,
    title: dto.summary || `Issue ${index + 1}`,
    status: categoryToWorkItemStatus(dto.statusCategory),
    statusId: dto.statusId ?? null,
    statusCategory: dto.statusCategory ?? null,
    order: typeof dto.issueNumber === "number" ? dto.issueNumber : index,
  };
}

function mapIssueDtoToDetail(
  dto: ExtendedIssueDto,
  index: number,
  projectKey?: string,
): IssueDetailData {
  const prefix = (projectKey || dto.key || "ISS").toUpperCase();
  const issueKey =
    dto.key ||
    (typeof dto.issueNumber === "number"
      ? `${prefix}-${dto.issueNumber}`
      : `${prefix}-${index + 1}`);

  const category = normalizeCategory(dto.statusCategory) || "TO_DO";

  return {
    id: dto.id,
    key: issueKey,
    projectId: dto.projectId,
    statusId: dto.statusId ?? null,
    statusName: dto.statusName?.trim() || "To Do",
    statusCategory: category,
    title: dto.summary || `Issue ${index + 1}`,
    description: dto.description ?? "",
    assigneeId: dto.assigneeId ?? null,
    reporterId: dto.reporterId ?? null,
    priority: "Medium",
    labels: [],
    dueDate: dto.dueDate ?? null,
    timeTracking: {
      loggedText: "",
      remainingText: "",
      progressPercent: 0,
      includeChildIssues: true,
    },
    startDate: null,
    category: null,
    team: null,
    createdAgo: dto.createdAt ?? "Just now",
    updatedAgo: dto.updatedAt ?? "Just now",
    watchers: 1,
    likes: 0,
    childIssues: [],
    linkedIssues: [],
    attachments: [],
    activities: [],
  };
}

interface ProjectWorkspaceClientProps {
  initialTab?: ProjectTabName;
  syncUrlOnTabChange?: boolean;
}

export function ProjectWorkspaceClient({
  initialTab = "Board",
  syncUrlOnTabChange = true,
}: ProjectWorkspaceClientProps) {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const projectId = params?.projectId ?? "landing-page";
  const fallbackTitle = formatProjectTitle(projectId);

  const board = useProjectBoard(projectId);

  const [projectMeta, setProjectMeta] = useState<ProjectApiResponse | null>(
    null,
  );
  const [loadingProjectMeta, setLoadingProjectMeta] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [activeBoardId, setActiveBoardId] = useState<string | null>(null);
  const [apiIssues, setApiIssues] = useState<ExtendedIssueDto[]>([]);
  const [loadingApiData, setLoadingApiData] = useState(false);

  const [activeTab, setActiveTab] = useState<ProjectTabName>(initialTab);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<WorkItemStatus>("TODO");
  const [quickstartOpen, setQuickstartOpen] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const handleSelectTab = (tabName: string) => {
    const matched =
      PROJECT_TABS.find((t) => t.name === tabName) ?? PROJECT_TABS[1];
    setActiveTab(matched.name);
    if (syncUrlOnTabChange) {
      router.replace(
        `/projects/${encodeURIComponent(projectId)}/${matched.slug}`,
      );
    }
  };

  const refreshIssues = async () => {
    const refreshed = await container.useCases.listIssues.execute(projectId, {
      offset: 0,
      limit: 20,
    });
    setApiIssues((refreshed ?? []) as ExtendedIssueDto[]);
  };

  useEffect(() => {
    let cancelled = false;
    setLoadingProjectMeta(true);
    setLoadingApiData(true);

    void Promise.allSettled([
      container.httpClient.get<
        ProjectApiResponse | { data?: ProjectApiResponse }
      >(`/projects/${encodeURIComponent(projectId)}`),
      container.useCases.listIssues.execute(projectId, {
        offset: 0,
        limit: 20,
      }),
      container.useCases.listBoards(projectId),
      container.httpClient.get<CurrentUserApi | { data?: CurrentUserApi }>(
        "/users/me",
      ),
    ])
      .then(([projectRes, issuesRes, boardsRes, meRes]) => {
        if (cancelled) return;

        if (projectRes.status === "fulfilled") {
          setProjectMeta(unwrapProject(projectRes.value));
        }

        if (issuesRes.status === "fulfilled") {
          setApiIssues((issuesRes.value ?? []) as ExtendedIssueDto[]);
        }

        if (boardsRes.status === "fulfilled") {
          const boardList = unwrapBoards(boardsRes.value);
          const preferred =
            boardList.find((b) => b.isDefault) ?? boardList[0] ?? null;
          setActiveBoardId(preferred?.id ?? null);
        }

        if (meRes.status === "fulfilled" && meRes.value) {
          const me =
            (meRes.value as { data?: CurrentUserApi }).data ??
            (meRes.value as CurrentUserApi);
          if (me?.id) setCurrentUserId(me.id);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingProjectMeta(false);
          setLoadingApiData(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const projectTitle = projectMeta?.name?.trim() || fallbackTitle;
  const projectKey = projectMeta?.key?.trim();

  const mergedItems = useMemo<ExtendedWorkItem[]>(() => {
    const byId = new Map<string, ExtendedWorkItem>();
    const idByKey = new Map<string, string>();

    const upsert = (item: ExtendedWorkItem) => {
      if (!item?.id) return;

      const normalizedKey = item.key?.trim().toUpperCase();
      const existingId = normalizedKey ? idByKey.get(normalizedKey) : undefined;

      // If the same issue arrives with a different local/server ID, keep one
      // canonical entry. API records are inserted first and therefore win.
      if (existingId && existingId !== item.id) {
        const existing = byId.get(existingId);
        if (existing) {
          byId.set(existingId, { ...item, ...existing, id: existingId });
        }
        return;
      }

      const existing = byId.get(item.id);
      byId.set(item.id, existing ? { ...item, ...existing, ...item } : item);
      if (normalizedKey) idByKey.set(normalizedKey, item.id);
    };

    // API is the canonical source and is always loaded first.
    apiIssues.forEach((dto, index) => {
      upsert(mapIssueDtoToWorkItem(dto, index));
    });

    // Keep board-only records as a fallback, without duplicating API issues.
    for (const rawItem of board.items as ExtendedWorkItem[]) {
      upsert(rawItem);
    }

    return Array.from(byId.values());
  }, [apiIssues, board.items]);

  const mergedDetailsMap = useMemo<Record<string, IssueDetailData>>(() => {
    const next: Record<string, IssueDetailData> = {};

    apiIssues.forEach((dto, index) => {
      next[dto.id] = mapIssueDtoToDetail(dto, index, projectKey);
    });

    for (const [id, detail] of Object.entries(board.issueDetailsMap)) {
      const existing = next[id];
      next[id] = existing
        ? {
            ...existing,
            ...detail,
            statusId: detail.statusId ?? existing.statusId ?? null,
            statusName: detail.statusName || existing.statusName,
            statusCategory:
              detail.statusCategory ?? existing.statusCategory ?? null,
          }
        : detail;
    }

    return next;
  }, [apiIssues, board.issueDetailsMap, projectKey]);

  const filteredItems = useMemo(
    () =>
      mergedItems.filter((item) =>
        item.title.toLowerCase().includes(searchQuery.trim().toLowerCase()),
      ),
    [mergedItems, searchQuery],
  );

  const allDetails = useMemo(
    () => Object.values(mergedDetailsMap),
    [mergedDetailsMap],
  );

  const selectedIssue: IssueDetailData | null = selectedIssueId
    ? (mergedDetailsMap[selectedIssueId] ?? null)
    : null;

  const handleIssueUpdated = async (updated: IssueDetailData) => {
    await board.updateIssueDetail(updated);

    setApiIssues((prev) =>
      prev.map((dto) =>
        dto.id === updated.id
          ? {
              ...dto,
              summary: updated.title,
              description: updated.description,
              dueDate: updated.dueDate,
              statusId: updated.statusId ?? dto.statusId ?? null,
              statusName: updated.statusName,
              statusCategory:
                updated.statusCategory ?? dto.statusCategory ?? null,
              assigneeId: updated.assigneeId,
              reporterId: updated.reporterId,
            }
          : dto,
      ),
    );
  };

  const handleOpenCreate = (status: WorkItemStatus = "TODO") => {
    setNewStatus(status);
    setCreateOpen(true);
  };

  const handleOpenIssueModal = (item: WorkItem, index: number) => {
    board.ensureDetail(item, index);
    setSelectedIssueId(item.id);
    setDetailModalOpen(true);
  };

  const handleCreatedIssue = (
    _workItemStatus: WorkItemStatus,
    detail: IssueDetailData,
    targetProjectId?: string,
  ) => {
    const issueProjectId = targetProjectId ?? projectId;

    // This view renders its issue list from apiIssues. Do not also call
    // board.createIssue here: that inserts the same issue into board.items,
    // and mergedItems then combines both collections, causing duplicates.
    if (issueProjectId !== projectId) return;

    // Optimistically insert/update the canonical issue in the API-backed list.
    setApiIssues((prev) => {
      const normalizedKey = detail.key?.trim().toUpperCase();
      const filtered = prev.filter((issue) => {
        const sameId = issue.id === detail.id;
        const sameKey =
          normalizedKey && issue.key?.trim().toUpperCase() === normalizedKey;
        return !sameId && !sameKey;
      });

      return [
        {
          id: detail.id,
          projectId: issueProjectId,
          key: detail.key,
          summary: detail.title,
          description: detail.description,
          dueDate: detail.dueDate,
          statusId: detail.statusId ?? null,
          statusName: detail.statusName,
          statusCategory: detail.statusCategory ?? null,
          assigneeId: detail.assigneeId,
          reporterId: detail.reporterId,
        },
        ...filtered,
      ];
    });

    // Reconcile the optimistic item with the persisted backend record.
    void refreshIssues();
  };

  return (
    <div className="flex h-full w-full min-w-0 overflow-hidden bg-white">
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <div className="z-20 shrink-0 border-b border-slate-200 bg-white px-6 pt-5 pb-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-[3px] bg-[#E9F2FF] text-[#0052CC]">
                <Kanban className="h-4 w-4" />
              </div>
              {loadingProjectMeta && !projectMeta?.name ? (
                <div className="h-6 w-44 animate-pulse rounded-[4px] bg-slate-200" />
              ) : (
                <h1 className="text-xl font-semibold tracking-tight text-slate-900 capitalize">
                  {projectTitle}
                </h1>
              )}
              {projectKey && (
                <span className="rounded-[3px] bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 uppercase">
                  {projectKey}
                </span>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => setQuickstartOpen((v) => !v)}
                title="Toggle quickstart"
              >
                <Pin className="h-3.5 w-3.5 rotate-45 text-slate-500" />
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-44">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search board"
                  className="h-8 pl-8 text-[13px]"
                />
              </div>

              <div className="flex -space-x-1.5">
                <Avatar className="h-7 w-7 ring-2 ring-white">
                  <AvatarFallback className="bg-slate-900 text-[11px] font-semibold text-white">
                    CS
                  </AvatarFallback>
                </Avatar>
                <button
                  type="button"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-600 ring-2 ring-white hover:bg-slate-200"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                </button>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5"
              >
                <ListFilter className="h-3.5 w-3.5" />
                Filter
              </Button>
              <Button type="button" variant="ghost" size="icon-sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-4 pb-6">
          {board.error && (
            <div
              role="alert"
              className="mb-4 rounded-[3px] border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900"
            >
              {board.error}
            </div>
          )}

          {board.loading || (loadingApiData && mergedItems.length === 0) ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-48 animate-pulse rounded-[6px] bg-slate-100"
                />
              ))}
            </div>
          ) : activeTab === "Summary" ? (
            <ProjectSummaryView
              projectId={projectId}
              projectTitle={projectTitle}
              issues={allDetails}
              searchQuery={searchQuery}
              onSelectIssue={(id) => {
                setSelectedIssueId(id);
                setDetailModalOpen(true);
              }}
              onSwitchTab={handleSelectTab}
              onQuickCreate={() => handleOpenCreate("TODO")}
              onAssignMe={(id) => {
                const target = mergedDetailsMap[id];
                if (!target || !currentUserId) return;
                void handleIssueUpdated({
                  ...target,
                  assigneeId: currentUserId,
                  updatedAgo: "Just now",
                });
              }}
            />
          ) : activeTab === "List" ? (
            <ProjectListView
              rows={buildListRowsFromDetails(mergedDetailsMap, searchQuery)}
              searchQuery={searchQuery}
              onSelectIssue={(id) => {
                setSelectedIssueId(id);
                setDetailModalOpen(true);
              }}
              onQuickCreate={() => handleOpenCreate("TODO")}
            />
          ) : activeTab === "Calendar" ? (
            <ProjectCalendarView
              issues={allDetails}
              searchQuery={searchQuery}
              onSelectIssue={(id) => {
                setSelectedIssueId(id);
                setDetailModalOpen(true);
              }}
              onQuickCreate={() => handleOpenCreate("TODO")}
            />
          ) : activeTab === "Timeline" ? (
            <ProjectTimelineView
              issues={allDetails}
              searchQuery={searchQuery}
              onSelectIssue={(id) => {
                setSelectedIssueId(id);
                setDetailModalOpen(true);
              }}
              onQuickCreate={() => handleOpenCreate("TODO")}
            />
          ) : activeTab === "Approvals" ? (
            <ProjectApprovalsView
              issues={allDetails}
              searchQuery={searchQuery}
              onSelectIssue={(id) => {
                setSelectedIssueId(id);
                setDetailModalOpen(true);
              }}
            />
          ) : activeTab === "Forms" ? (
            <ProjectFormsView
              projectId={projectId}
              searchQuery={searchQuery}
              onPromoteFormToIssue={board.createIssue}
            />
          ) : activeTab === "Pages" ? (
            <ProjectPagesView
              projectTitle={projectTitle}
              searchQuery={searchQuery}
              onCreateIssueFromPage={board.createIssue}
            />
          ) : activeTab === "Attachments" ? (
            <ProjectAttachmentsView
              searchQuery={searchQuery}
              onOpenIssue={(id) => {
                const target = mergedDetailsMap[id] ?? allDetails[0];
                if (target) {
                  setSelectedIssueId(target.id);
                  setDetailModalOpen(true);
                }
              }}
            />
          ) : activeTab === "Issues" ? (
            <ProjectIssuesHybridView
              projectId={projectId}
              projectTitle={projectTitle}
              issues={allDetails}
              searchQuery={searchQuery}
              onUpdateIssue={handleIssueUpdated}
              onQuickCreate={() => handleOpenCreate("TODO")}
            />
          ) : (
            <ProjectBoardView
              projectId={projectId}
              projectName={projectMeta?.name?.trim() || null}
              loadingProjectName={loadingProjectMeta && !projectMeta?.name}
              boardId={activeBoardId}
              items={filteredItems}
              issueDetailsMap={mergedDetailsMap}
              draggedItemId={board.draggedItemId}
              dragOverColumn={board.dragOverColumn}
              dragOverItemId={board.dragOverItemId}
              onDragStartItem={board.setDraggedItemId}
              onDragOverColumn={board.setDragOverColumn}
              onDragOverItem={board.setDragOverItemId}
              onDragEnd={() => {
                board.setDraggedItemId(null);
                board.setDragOverColumn(null);
                board.setDragOverItemId(null);
              }}
              onDropColumn={(col) => void board.dropOnColumn(col)}
              onTransitionIssue={async (issueId, _targetStatus, statusId) => {
                if (!statusId) return;
                await container.useCases.transitionIssue.execute(
                  issueId,
                  statusId,
                );
                await refreshIssues();
              }}
              onOpenCreate={handleOpenCreate}
              onOpenIssue={handleOpenIssueModal}
            />
          )}
        </div>
      </div>

      {quickstartOpen && (
        <QuickstartDrawer
          projectId={projectId}
          onGuideToList={() => handleSelectTab("List")}
        />
      )}

      <CreateIssueModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        projectId={projectId}
        projectTitle={projectTitle}
        defaultStatus={newStatus}
        issueNumber={mergedItems.length + 1}
        onCreated={handleCreatedIssue}
      />

      <IssueDetailModal
        issue={selectedIssue}
        open={detailModalOpen}
        onOpenChange={setDetailModalOpen}
        onUpdateIssue={handleIssueUpdated}
      />
    </div>
  );
}
