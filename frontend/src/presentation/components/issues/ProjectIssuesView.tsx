"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Download,
  Equal,
  ExternalLink,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  Share2,
  UserCheck,
  Zap,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { container } from "@/infrastructure/config/container";
import { safeApiErrorMessage } from "@/infrastructure/http/safe-api-error-message";
import { IssueAttachmentsSection } from "@/presentation/components/issue-detail/IssueAttachmentsSection";

import {
  getJiraUserTitle,
  JiraUserPicker,
  type JiraPickerUser,
} from "@/presentation/components/issue-detail/JiraUserPicker";
import {
  getStatusBadgeClass,
  getUserInitials,
  type ActivityFilterTab,
  type IssueActivityEntry,
  type IssueAttachmentItem,
  type IssueDetailData,
  type IssuePriorityOption,
  type WorkflowStatusOption,
} from "@/presentation/components/issue-detail/issue-detail.types";
import { IssueActivitySection } from "@/presentation/components/issue-detail/IssueActivitySection";

interface ProjectIssuesHybridViewProps {
  projectId?: string;
  projectTitle: string;
  issues: IssueDetailData[];
  searchQuery?: string;
  onUpdateIssue: (updated: IssueDetailData) => void | Promise<void>;
  onQuickCreate: () => void;
}

type SortField = "priority" | "createdAt" | "updatedAt" | "key";
type SortDir = "ASC" | "DESC";
type FilterMode = "open" | "all" | "mine";

const PRIORITY_RANK: Record<IssuePriorityOption, number> = {
  Highest: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

const PRIORITIES: IssuePriorityOption[] = ["Highest", "High", "Medium", "Low"];
const PAGE_SIZE = 12;

function unwrapList<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.items)) return obj.items as T[];
    if (Array.isArray(obj.data)) return obj.data as T[];
  }
  return [];
}

function unwrapObject<T>(raw: unknown): T | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (obj.data && typeof obj.data === "object") {
    return obj.data as T;
  }
  return obj as T;
}

function IssueTypeMiniIcon({ category }: { category?: string | null }) {
  const c = (category ?? "").toUpperCase();
  if (c.includes("EPIC")) {
    return (
      <Zap className="h-3.5 w-3.5 shrink-0 fill-[#6554C0] text-[#6554C0]" />
    );
  }
  if (c.includes("BUG")) {
    return <CircleDot className="h-3.5 w-3.5 shrink-0 text-[#DE350B]" />;
  }
  if (c.includes("STORY")) {
    return (
      <Bookmark className="h-3.5 w-3.5 shrink-0 fill-[#36B37E] text-[#36B37E]" />
    );
  }
  return (
    <CheckSquare className="h-3.5 w-3.5 shrink-0 fill-[#4BADE8] text-white" />
  );
}

function PriorityMiniIcon({ priority }: { priority: IssuePriorityOption }) {
  if (priority === "Highest") {
    return <ArrowUp className="h-3.5 w-3.5 shrink-0 text-[#DE350B]" />;
  }
  if (priority === "High") {
    return <ArrowUp className="h-3.5 w-3.5 shrink-0 text-[#FF8B00]" />;
  }
  if (priority === "Low") {
    return <ArrowDown className="h-3.5 w-3.5 shrink-0 text-[#0065FF]" />;
  }
  return <Equal className="h-3.5 w-3.5 shrink-0 text-[#FF991F]" />;
}

export function ProjectIssuesHybridView({
  projectId,
  projectTitle,
  issues,
  searchQuery = "",
  onUpdateIssue,
  onQuickCreate,
}: ProjectIssuesHybridViewProps) {
  const [filterMode, setFilterMode] = useState<FilterMode>("open");
  const [sortField, setSortField] = useState<SortField>("priority");
  const [sortDir, setSortDir] = useState<SortDir>("DESC");
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState<JiraPickerUser[]>([]);
  const [currentUser, setCurrentUser] = useState<JiraPickerUser | null>(null);
  const [statuses, setStatuses] = useState<WorkflowStatusOption[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(
    issues[0]?.id ?? null,
  );
  const [focusedPane, setFocusedPane] = useState(false);

  const [editingTitle, setEditingTitle] = useState(false);
  const [editingDesc, setEditingDesc] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [descDraft, setDescDraft] = useState("");

  const [activityTab, setActivityTab] = useState<ActivityFilterTab>("Comments");
  const [newestFirst, setNewestFirst] = useState(true);
  const [commentInput, setCommentInput] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [worklogOpen, setWorklogOpen] = useState(false);
  const [worklogLogged, setWorklogLogged] = useState("1h");
  const [worklogRemaining, setWorklogRemaining] = useState("2h");
  const [worklogComment, setWorklogComment] = useState("");
  const [summaryNote, setSummaryNote] = useState<string | null>(null);

  const [loadingDetail, setLoadingDetail] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [votes, setVotes] = useState(0);
  const [voted, setVoted] = useState(false);
  const [watching, setWatching] = useState(true);

  const commentInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Load users + me + board columns
  useEffect(() => {
    let cancelled = false;
    void Promise.allSettled([
      container.httpClient.get<JiraPickerUser[] | { items?: JiraPickerUser[] }>(
        "/users",
      ),
      container.httpClient.get<JiraPickerUser | { data?: JiraPickerUser }>(
        "/users/me",
      ),
    ]).then(([usersRes, meRes]) => {
      if (cancelled) return;
      const loadedUsers =
        usersRes.status === "fulfilled"
          ? unwrapList<JiraPickerUser>(usersRes.value)
          : [];
      setUsers(loadedUsers);

      const me =
        meRes.status === "fulfilled"
          ? unwrapObject<JiraPickerUser>(meRes.value)
          : null;
      setCurrentUser(me?.id ? me : (loadedUsers[0] ?? null));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = issues.filter((item) => {
      if (filterMode === "open") {
        if ((item.statusCategory ?? "").toUpperCase() === "DONE") return false;
      } else if (filterMode === "mine") {
        if (!currentUser?.id || item.assigneeId !== currentUser.id)
          return false;
      }
      if (!q) return true;
      return (
        item.key.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q)
      );
    });

    const factor = sortDir === "ASC" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortField === "priority") {
        return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) * factor;
      }
      if (sortField === "key") {
        return a.key.localeCompare(b.key) * factor;
      }
      if (sortField === "createdAt") {
        return a.createdAgo.localeCompare(b.createdAgo) * factor;
      }
      return a.updatedAgo.localeCompare(b.updatedAgo) * factor;
    });
  }, [issues, searchQuery, filterMode, sortField, sortDir, currentUser?.id]);

  const totalPages = Math.max(1, Math.ceil(filteredIssues.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedIssues = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredIssues.slice(start, start + PAGE_SIZE);
  }, [filteredIssues, safePage]);

  useEffect(() => {
    if (filteredIssues.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !filteredIssues.some((i) => i.id === selectedId)) {
      setSelectedId(filteredIssues[0].id);
    }
  }, [filteredIssues, selectedId]);

  const selectedIndex = useMemo(
    () => filteredIssues.findIndex((i) => i.id === selectedId),
    [filteredIssues, selectedId],
  );
  const selectedIssue =
    selectedIndex >= 0 ? filteredIssues[selectedIndex] : null;

  // Sync draft edit + load comments/worklogs + board columns for selected issue
  useEffect(() => {
    if (!selectedIssue) return;
    setTitleDraft(selectedIssue.title);
    setDescDraft(selectedIssue.description ?? "");
    setEditingTitle(false);
    setEditingDesc(false);
    setEditingCommentId(null);
    setSummaryNote(null);
    setApiError(null);
    setVotes(selectedIssue.likes ?? 0);

    const pid = selectedIssue.projectId || projectId;
    if (!pid) return;

    let cancelled = false;
    setLoadingDetail(true);

    void Promise.allSettled([
      container.useCases.getBoardColumns(pid),
      container.useCases.issueComments.list(selectedIssue.id),
      container.useCases.issueWorklogs.list(selectedIssue.id),
    ])
      .then(([colsRes, commentsRes, worklogsRes]) => {
        if (cancelled) return;
        const userMap = new Map(users.map((u) => [u.id, u]));

        if (colsRes.status === "fulfilled") {
          const cols = unwrapList<{
            id?: string;
            statusId?: string;
            name?: string;
            title?: string;
            category?: string | null;
          }>(colsRes.value);
          const mapped = cols
            .map((c, idx) => ({
              id: c.statusId ?? c.id ?? `col-${idx}`,
              name: (c.name ?? c.title ?? "Status").trim(),
              category: c.category ?? null,
            }))
            .filter((s) => Boolean(s.id && s.name));
          if (mapped.length > 0) setStatuses(mapped);
        }

        const remoteComments =
          commentsRes.status === "fulfilled"
            ? unwrapList<{
                id: string;
                content?: string;
                body?: string;
                authorId?: string;
                createdAt?: string;
              }>(commentsRes.value).map<IssueActivityEntry>((c) => {
                const actor = c.authorId ? userMap.get(c.authorId) : undefined;
                return {
                  id: c.id,
                  type: "comment",
                  actorId: c.authorId ?? null,
                  actorName: actor
                    ? getJiraUserTitle(actor)
                    : (c.authorId ?? "User"),
                  actorAvatarUrl: actor?.avatarUrl ?? null,
                  timeAgo: c.createdAt ?? "Just now",
                  summary: "added a comment",
                  commentText: c.content ?? c.body ?? "",
                  canEditDelete: true,
                };
              })
            : [];

        const remoteWorklogs =
          worklogsRes.status === "fulfilled"
            ? unwrapList<{
                id: string;
                timeSpentSeconds?: number;
                description?: string;
                comment?: string;
                authorId?: string;
                createdAt?: string;
              }>(worklogsRes.value).map<IssueActivityEntry>((w) => {
                const actor = w.authorId ? userMap.get(w.authorId) : undefined;
                const mins = Math.round((w.timeSpentSeconds ?? 0) / 60);
                return {
                  id: w.id,
                  type: "worklog",
                  actorId: w.authorId ?? null,
                  actorName: actor
                    ? getJiraUserTitle(actor)
                    : (w.authorId ?? "User"),
                  actorAvatarUrl: actor?.avatarUrl ?? null,
                  timeAgo: w.createdAt ?? "Just now",
                  summary: `logged ${mins}m`,
                  commentText: w.description ?? w.comment ?? undefined,
                  canEditDelete: true,
                };
              })
            : [];

        if (remoteComments.length > 0 || remoteWorklogs.length > 0) {
          const mergedActs = [
            ...remoteComments,
            ...remoteWorklogs,
            ...selectedIssue.activities.filter(
              (a) =>
                !remoteComments.some((rc) => rc.id === a.id) &&
                !remoteWorklogs.some((rw) => rw.id === a.id),
            ),
          ];
          void onUpdateIssue({ ...selectedIssue, activities: mergedActs });
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIssue?.id, projectId]);

  const filteredActivities = useMemo(() => {
    if (!selectedIssue) return [];
    const list = selectedIssue.activities.filter((act) => {
      if (activityTab === "All") return true;
      if (activityTab === "Comments") return act.type === "comment";
      if (activityTab === "History") return act.type === "history";
      if (activityTab === "Work log") return act.type === "worklog";
      if (activityTab === "Approvals") return act.type === "approval";
      return true;
    });
    return newestFirst ? list : [...list].reverse();
  }, [selectedIssue, activityTab, newestFirst]);

  const actorLabel = currentUser ? getJiraUserTitle(currentUser) : "User";

  const commitIssue = async (next: IssueDetailData) => {
    await onUpdateIssue({ ...next, updatedAgo: "Just now" });
  };

  const appendHistory = (
    base: IssueDetailData,
    summary: string,
    fromValue?: string,
    toValue?: string,
  ): IssueActivityEntry[] => [
    {
      id: crypto.randomUUID(),
      type: "history",
      actorId: currentUser?.id ?? null,
      actorName: actorLabel,
      actorAvatarUrl: currentUser?.avatarUrl ?? null,
      timeAgo: "Just now",
      summary,
      fromValue,
      toValue,
    },
    ...base.activities,
  ];

  const handleSaveTitleOrDesc = async () => {
    if (!selectedIssue) return;
    const cleanTitle = titleDraft.trim() || selectedIssue.title;
    const next: IssueDetailData = {
      ...selectedIssue,
      title: cleanTitle,
      description: descDraft,
    };
    await commitIssue(next);
    try {
      await container.useCases.updateIssue.execute(selectedIssue.id, {
        summary: cleanTitle,
        description: descDraft || undefined,
      });
    } catch (err) {
      setApiError(safeApiErrorMessage(err, "Failed to update issue."));
    }
  };

  const handleTransitionStatus = async (st: WorkflowStatusOption) => {
    if (!selectedIssue) return;
    await commitIssue({
      ...selectedIssue,
      statusId: st.id,
      statusName: st.name,
      statusCategory: st.category ?? selectedIssue.statusCategory ?? null,
      activities: appendHistory(
        selectedIssue,
        "changed the Status",
        selectedIssue.statusName,
        st.name,
      ),
    });
    try {
      await container.useCases.transitionIssue.execute(selectedIssue.id, st.id);
    } catch (err) {
      setApiError(safeApiErrorMessage(err, "Failed to transition status."));
    }
  };

  const handleAddComment = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedIssue) return;
    const trimmed = commentInput.trim();
    if (!trimmed) return;

    const tempId = crypto.randomUUID();
    const entry: IssueActivityEntry = {
      id: tempId,
      type: "comment",
      actorId: currentUser?.id ?? null,
      actorName: actorLabel,
      actorAvatarUrl: currentUser?.avatarUrl ?? null,
      timeAgo: "Just now",
      summary: "added a comment",
      commentText: trimmed,
      canEditDelete: true,
    };
    await commitIssue({
      ...selectedIssue,
      activities: [entry, ...selectedIssue.activities],
    });
    setCommentInput("");

    try {
      await container.useCases.issueComments.create(selectedIssue.id, trimmed);
    } catch (err) {
      setApiError(safeApiErrorMessage(err, "Failed to save comment."));
    }
  };

  const handleAttachFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedIssue) return;
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    const added: IssueAttachmentItem[] = files.map((f) => ({
      id: crypto.randomUUID(),
      name: f.name,
      url: URL.createObjectURL(f),
      mimeType: f.type,
      sizeLabel: `${Math.max(1, Math.round(f.size / 1024))} KB`,
      uploadedAgo: "Just now",
      isImage: f.type.startsWith("image/"),
    }));
    void commitIssue({
      ...selectedIssue,
      attachments: [...selectedIssue.attachments, ...added],
      activities: appendHistory(
        selectedIssue,
        `attached ${files.map((f) => f.name).join(", ")}`,
      ),
    });
    e.target.value = "";
  };

  const assigneeUser = selectedIssue
    ? (users.find((u) => u.id === selectedIssue.assigneeId) ?? null)
    : null;
  const reporterUser = selectedIssue
    ? (users.find((u) => u.id === selectedIssue.reporterId) ?? null)
    : null;

  const filterTitle =
    filterMode === "open"
      ? "Open issues"
      : filterMode === "mine"
        ? "Assigned to me"
        : "All issues";

  return (
    <div className="flex w-full overflow-hidden bg-white">
      {/* Left Queue Panel */}
      {!focusedPane && (
        <aside className="flex w-[320px] shrink-0 flex-col border-r border-[#DFE1E6] bg-[#F7F8F9]">
          <div className="border-b border-[#DFE1E6] bg-white px-4 pt-3.5 pb-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[18px] font-semibold text-[#172B4D]">
                {filterTitle}
              </h2>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex cursor-pointer items-center gap-0.5 text-[12px] font-medium text-[#0052CC] hover:underline"
                  >
                    Switch filter
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-[4px]">
                  <DropdownMenuItem onClick={() => setFilterMode("open")}>
                    Open issues
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterMode("all")}>
                    All issues
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterMode("mine")}>
                    Assigned to me
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="mt-2.5 flex items-center gap-1.5">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex h-8 flex-1 cursor-pointer items-center justify-between rounded-[3px] border border-[#DFE1E6] bg-white px-2.5 text-[12px] text-[#172B4D] hover:bg-[#F4F5F7]"
                  >
                    <span>
                      Order by{" "}
                      {sortField === "priority"
                        ? "Priority"
                        : sortField === "key"
                          ? "Key"
                          : sortField === "createdAt"
                            ? "Created"
                            : "Updated"}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-[#5E6C84]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="rounded-[4px]">
                  <DropdownMenuItem onClick={() => setSortField("priority")}>
                    Priority
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSortField("key")}>
                    Key
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSortField("createdAt")}>
                    Created
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSortField("updatedAt")}>
                    Updated
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <button
                type="button"
                onClick={() =>
                  setSortDir((d) => (d === "ASC" ? "DESC" : "ASC"))
                }
                title="Toggle sort direction"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[3px] border border-[#DFE1E6] bg-white text-[#42526E] hover:bg-[#F4F5F7]"
              >
                {sortDir === "ASC" ? (
                  <ArrowUp className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="flex-1 divide-y divide-[#EBECF0] overflow-y-auto bg-white">
            {pagedIssues.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#5E6C84]">
                No matching issues.
              </div>
            ) : (
              pagedIssues.map((item) => {
                const active = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={cn(
                      "flex w-full cursor-pointer items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors",
                      active
                        ? "border-l-[3px] border-l-[#0052CC] bg-[#E9F2FF]"
                        : "hover:bg-[#F4F5F7]",
                    )}
                  >
                    <span className="mt-0.5">
                      <IssueTypeMiniIcon category={item.statusCategory} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-semibold text-[#0052CC]">
                        {item.key}
                      </p>
                      <p className="truncate text-[13px] text-[#172B4D]">
                        {item.title}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Queue Footer */}
          <div className="border-t border-[#DFE1E6] bg-[#F7F8F9] px-3 py-2">
            <button
              type="button"
              onClick={onQuickCreate}
              className="flex w-full cursor-pointer items-center gap-1.5 rounded-[3px] px-1.5 py-1 text-[13px] font-medium text-[#42526E] hover:bg-[#EBECF0]"
            >
              <Plus className="h-4 w-4" />
              Create issue
            </button>
            <div className="mt-1.5 flex items-center justify-between px-1.5 text-xs text-[#5E6C84]">
              <button
                type="button"
                onClick={() => setPage(1)}
                title="Refresh list"
                className="cursor-pointer rounded p-1 hover:bg-[#EBECF0]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="cursor-pointer rounded p-1 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .slice(0, 5)
                  .map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPage(n)}
                      className={cn(
                        "h-6 min-w-6 cursor-pointer rounded-[3px] px-1.5 text-xs font-medium",
                        n === safePage
                          ? "bg-[#E9F2FF] font-bold text-[#0052CC]"
                          : "hover:bg-[#EBECF0]",
                      )}
                    >
                      {n}
                    </button>
                  ))}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="cursor-pointer rounded p-1 disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Main Detail Pane */}
      <section className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-white px-7 py-5">
        {!selectedIssue ? (
          <div className="flex flex-1 items-center justify-center text-sm text-[#5E6C84]">
            Select an issue from the list to view details.
          </div>
        ) : (
          <>
            {/* Breadcrumb & Counter */}
            <div className="flex items-center justify-between gap-3 text-[13px] text-[#5E6C84]">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-[3px] bg-[#E9F2FF] text-[#0052CC]">
                  <IssueTypeMiniIcon category={selectedIssue.statusCategory} />
                </span>
                <span className="text-[#0052CC] hover:underline">
                  {projectTitle}
                </span>
                <span>/</span>
                <span className="font-medium text-[#0052CC]">
                  {selectedIssue.key}
                </span>
                {loadingDetail && (
                  <span className="text-[11px] text-[#5E6C84]">Syncing...</span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="mr-1 text-xs">
                  {selectedIndex + 1} of {filteredIssues.length}
                </span>
                <button
                  type="button"
                  disabled={selectedIndex <= 0}
                  onClick={() =>
                    setSelectedId(filteredIssues[selectedIndex - 1]?.id ?? null)
                  }
                  className="cursor-pointer rounded-[3px] p-1 hover:bg-[#F1F2F4] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4 rotate-90" />
                </button>
                <button
                  type="button"
                  disabled={selectedIndex >= filteredIssues.length - 1}
                  onClick={() =>
                    setSelectedId(filteredIssues[selectedIndex + 1]?.id ?? null)
                  }
                  className="cursor-pointer rounded-[3px] p-1 hover:bg-[#F1F2F4] disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4 rotate-90" />
                </button>
                <button
                  type="button"
                  onClick={() => setFocusedPane((v) => !v)}
                  title={
                    focusedPane ? "Show issue queue" : "Expand detail pane"
                  }
                  className="cursor-pointer rounded-[3px] p-1 hover:bg-[#F1F2F4]"
                >
                  {focusedPane ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Title */}
            <div className="mt-2.5">
              {editingTitle ? (
                <Input
                  autoFocus
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onBlur={() => {
                    setEditingTitle(false);
                    void handleSaveTitleOrDesc();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      setEditingTitle(false);
                      void handleSaveTitleOrDesc();
                    }
                  }}
                  className="h-10 rounded-[3px] text-[22px] font-semibold text-[#172B4D]"
                />
              ) : (
                <h1
                  onClick={() => setEditingTitle(true)}
                  className="cursor-pointer rounded-[3px] py-0.5 text-[24px] leading-snug font-semibold text-[#172B4D] hover:bg-[#F4F5F7]"
                >
                  {selectedIssue.title}
                </h1>
              )}
            </div>

            {/* Toolbar */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#EBECF0] pb-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setEditingDesc(true)}
                  className="h-8 gap-1.5 rounded-[3px] bg-[#F1F2F4] text-xs font-medium text-[#172B4D] hover:bg-[#EBECF0]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setActivityTab("Comments");
                    requestAnimationFrame(() =>
                      commentInputRef.current?.focus(),
                    );
                  }}
                  className="h-8 gap-1.5 rounded-[3px] bg-[#F1F2F4] text-xs font-medium text-[#172B4D] hover:bg-[#EBECF0]"
                >
                  Add comment
                </Button>
                {currentUser && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      void commitIssue({
                        ...selectedIssue,
                        assigneeId: currentUser.id,
                      })
                    }
                    className="h-8 gap-1.5 rounded-[3px] bg-[#F1F2F4] text-xs font-medium text-[#172B4D] hover:bg-[#EBECF0]"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    Assign
                  </Button>
                )}

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="h-8 gap-1 rounded-[3px] bg-[#F1F2F4] text-xs font-medium text-[#172B4D] hover:bg-[#EBECF0]"
                    >
                      More
                      <ChevronDown className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="rounded-[4px]">
                    <DropdownMenuItem
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Attach files
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        setSummaryNote(
                          `${selectedIssue.key} · ${selectedIssue.statusName} · ${selectedIssue.activities.length} activities`,
                        )
                      }
                    >
                      Summarize issue
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className={cn(
                        "h-8 gap-1 rounded-[3px] px-3 text-xs font-bold uppercase",
                        getStatusBadgeClass(selectedIssue.statusCategory),
                      )}
                    >
                      {selectedIssue.statusName}
                      <ChevronDown className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="rounded-[4px]">
                    {statuses.map((st) => (
                      <DropdownMenuItem
                        key={st.id}
                        onClick={() => void handleTransitionStatus(st)}
                      >
                        {st.name}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-sm"
                  onClick={() => {
                    if (typeof window === "undefined") return;
                    void navigator.clipboard.writeText(window.location.href);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  title={copied ? "Copied!" : "Share link"}
                  className="h-8 w-8 rounded-[3px] bg-[#F1F2F4] text-[#42526E]"
                >
                  <Share2 className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const blob = new Blob(
                      [JSON.stringify(selectedIssue, null, 2)],
                      { type: "application/json" },
                    );
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `${selectedIssue.key}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="h-8 gap-1.5 rounded-[3px] bg-[#F1F2F4] text-xs font-medium text-[#172B4D]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export
                </Button>
              </div>
            </div>

            {apiError && (
              <div className="mt-3 rounded-[3px] border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
                {apiError}
              </div>
            )}

            {/* 2-Column Classic Body */}
            <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="min-w-0 space-y-6 lg:col-span-8">
                {/* Details Grid */}
                <div>
                  <h3 className="border-b border-[#DFE1E6] pb-1 text-[14px] font-semibold text-[#172B4D]">
                    Details
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2.5 text-[13px] sm:grid-cols-2">
                    <div className="grid grid-cols-12 items-center">
                      <span className="col-span-5 text-[#5E6C84]">Type:</span>
                      <span className="col-span-7 flex items-center gap-1.5 font-medium text-[#172B4D]">
                        <IssueTypeMiniIcon
                          category={selectedIssue.statusCategory}
                        />
                        {selectedIssue.category || "Task"}
                      </span>
                    </div>
                    <div className="grid grid-cols-12 items-center">
                      <span className="col-span-5 text-[#5E6C84]">Status:</span>
                      <span className="col-span-7 font-medium text-[#172B4D]">
                        {selectedIssue.statusName}
                      </span>
                    </div>
                    <div className="grid grid-cols-12 items-center">
                      <span className="col-span-5 text-[#5E6C84]">
                        Priority:
                      </span>
                      <span className="col-span-7">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[3px] px-1 py-0.5 text-[#172B4D] hover:bg-[#F1F2F4]"
                            >
                              <PriorityMiniIcon
                                priority={selectedIssue.priority}
                              />
                              {selectedIssue.priority}
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent className="rounded-[4px]">
                            {PRIORITIES.map((p) => (
                              <DropdownMenuItem
                                key={p}
                                onClick={() =>
                                  void commitIssue({
                                    ...selectedIssue,
                                    priority: p,
                                  })
                                }
                              >
                                <PriorityMiniIcon priority={p} />
                                {p}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </span>
                    </div>
                    <div className="grid grid-cols-12 items-center">
                      <span className="col-span-5 text-[#5E6C84]">
                        Due date:
                      </span>
                      <span className="col-span-7 text-[#172B4D]">
                        {selectedIssue.dueDate || "None"}
                      </span>
                    </div>
                    <div className="grid grid-cols-12 items-start">
                      <span className="col-span-5 pt-0.5 text-[#5E6C84]">
                        Labels:
                      </span>
                      <div className="col-span-7 flex flex-wrap gap-1">
                        {selectedIssue.labels.length > 0 ? (
                          selectedIssue.labels.map((lbl) => (
                            <Badge
                              key={lbl}
                              variant="secondary"
                              className="rounded-[3px] bg-[#DEEBFF] text-[11px] font-medium text-[#0052CC]"
                            >
                              {lbl}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-[#5E6C84]">None</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <h3 className="border-b border-[#DFE1E6] pb-1 text-[14px] font-semibold text-[#172B4D]">
                    Description
                  </h3>
                  {editingDesc ? (
                    <div className="mt-2.5 space-y-2">
                      <textarea
                        autoFocus
                        rows={6}
                        value={descDraft}
                        onChange={(e) => setDescDraft(e.target.value)}
                        className="w-full rounded-[3px] border border-[#2684FF] p-2.5 text-[13px] text-[#172B4D] focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            setEditingDesc(false);
                            void handleSaveTitleOrDesc();
                          }}
                          className="h-7 rounded-[3px] bg-[#0052CC] text-xs text-white"
                        >
                          Save
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingDesc(false);
                            setDescDraft(selectedIssue.description ?? "");
                          }}
                          className="h-7 rounded-[3px] text-xs"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => setEditingDesc(true)}
                      className="mt-2.5 cursor-pointer whitespace-pre-wrap rounded-[3px] p-1.5 text-[13px] leading-relaxed text-[#172B4D] hover:bg-[#F7F8F9]"
                    >
                      {selectedIssue.description ||
                        "Click to add a description..."}
                    </div>
                  )}
                </div>

                {/* Attachments */}
                <div>
                  <div className="flex items-center justify-between border-b border-[#DFE1E6] pb-1">
                    <h3 className="text-[14px] font-semibold text-[#172B4D]">
                      Attachments
                    </h3>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs text-[#0052CC] hover:underline"
                    >
                      <Paperclip className="h-3 w-3" />
                      Add
                    </button>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleAttachFiles}
                  />
                  <IssueAttachmentsSection
                    attachments={selectedIssue.attachments ?? []}
                    onRemove={(id) =>
                      void commitIssue({
                        ...selectedIssue,
                        attachments: (selectedIssue.attachments ?? []).filter(
                          (a) => a.id !== id,
                        ),
                      })
                    }
                  />
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-2.5 flex cursor-pointer items-center justify-center gap-1.5 rounded-[3px] border border-dashed border-[#C1C7D0] bg-[#FAFBFC] py-4 text-xs text-[#5E6C84] hover:border-[#0052CC] hover:bg-[#E9F2FF]/30"
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                    <span>Drop files to attach, or browse.</span>
                  </div>
                </div>

                {/* Activity / Comments / Worklog */}
                <IssueActivitySection
                  currentUser={currentUser}
                  activeTab={activityTab}
                  newestFirst={newestFirst}
                  activities={filteredActivities}
                  commentInput={commentInput}
                  commentInputRef={commentInputRef}
                  editingCommentId={editingCommentId}
                  editingCommentText={editingCommentText}
                  worklogOpen={worklogOpen}
                  worklogLogged={worklogLogged}
                  worklogRemaining={worklogRemaining}
                  worklogComment={worklogComment}
                  summaryNote={summaryNote}
                  onSelectTab={setActivityTab}
                  onToggleOrder={() => setNewestFirst((v) => !v)}
                  onSummarize={() =>
                    setSummaryNote(
                      `${selectedIssue.key} is ${selectedIssue.statusName} with ${selectedIssue.activities.length} entries.`,
                    )
                  }
                  onDismissSummary={() => setSummaryNote(null)}
                  onCommentInputChange={setCommentInput}
                  onAddComment={(e) => void handleAddComment(e)}
                  onStartEditComment={(id, text) => {
                    setEditingCommentId(id);
                    setEditingCommentText(text);
                  }}
                  onChangeEditingComment={setEditingCommentText}
                  onSaveEditComment={(id) => {
                    const trimmed = editingCommentText.trim();
                    void commitIssue({
                      ...selectedIssue,
                      activities: selectedIssue.activities.map((a) =>
                        a.id === id ? { ...a, commentText: trimmed } : a,
                      ),
                    });
                    setEditingCommentId(null);
                    void container.useCases.issueComments.update(
                      selectedIssue.id,
                      id,
                      trimmed,
                    );
                  }}
                  onCancelEditComment={() => setEditingCommentId(null)}
                  onDeleteActivity={(id) => {
                    const target = selectedIssue.activities.find(
                      (a) => a.id === id,
                    );
                    void commitIssue({
                      ...selectedIssue,
                      activities: selectedIssue.activities.filter(
                        (a) => a.id !== id,
                      ),
                    });
                    if (target?.type === "comment") {
                      void container.useCases.issueComments.remove(
                        selectedIssue.id,
                        id,
                      );
                    }
                  }}
                  onToggleWorklogForm={setWorklogOpen}
                  onChangeWorklogLogged={setWorklogLogged}
                  onChangeWorklogRemaining={setWorklogRemaining}
                  onChangeWorklogComment={setWorklogComment}
                  onSubmitWorklog={(e) => {
                    e.preventDefault();
                    const entry: IssueActivityEntry = {
                      id: crypto.randomUUID(),
                      type: "worklog",
                      actorId: currentUser?.id ?? null,
                      actorName: actorLabel,
                      actorAvatarUrl: currentUser?.avatarUrl ?? null,
                      timeAgo: "Just now",
                      summary: `logged ${worklogLogged.trim() || "30m"}`,
                      commentText: worklogComment.trim() || undefined,
                      canEditDelete: true,
                    };
                    void commitIssue({
                      ...selectedIssue,
                      activities: [entry, ...selectedIssue.activities],
                    });
                    setWorklogComment("");
                    setWorklogOpen(false);
                  }}
                  onApprove={() => {
                    void commitIssue({
                      ...selectedIssue,
                      activities: [
                        {
                          id: crypto.randomUUID(),
                          type: "approval",
                          actorId: currentUser?.id ?? null,
                          actorName: actorLabel,
                          actorAvatarUrl: currentUser?.avatarUrl ?? null,
                          timeAgo: "Just now",
                          summary: "approved this issue",
                          toValue: "Approved",
                        },
                        ...selectedIssue.activities,
                      ],
                    });
                  }}
                  onRequestChanges={() => {
                    void commitIssue({
                      ...selectedIssue,
                      activities: [
                        {
                          id: crypto.randomUUID(),
                          type: "approval",
                          actorId: currentUser?.id ?? null,
                          actorName: actorLabel,
                          actorAvatarUrl: currentUser?.avatarUrl ?? null,
                          timeAgo: "Just now",
                          summary: "requested changes",
                          toValue: "Changes requested",
                        },
                        ...selectedIssue.activities,
                      ],
                    });
                  }}
                />
              </div>

              {/* Right Meta Column */}
              <div className="space-y-6 lg:col-span-4">
                <div>
                  <h3 className="border-b border-[#DFE1E6] pb-1 text-[14px] font-semibold text-[#172B4D]">
                    People
                  </h3>
                  <div className="mt-3 space-y-2.5 text-[13px]">
                    <div className="grid grid-cols-12 items-center">
                      <span className="col-span-4 text-[#5E6C84]">
                        Assignee:
                      </span>
                      <div className="col-span-8">
                        <JiraUserPicker
                          users={users}
                          value={selectedIssue.assigneeId}
                          currentUser={currentUser}
                          onChange={(assigneeId) => {
                            void commitIssue({ ...selectedIssue, assigneeId });
                            void container.useCases.updateIssue.execute(
                              selectedIssue.id,
                              { assigneeId: assigneeId ?? undefined },
                            );
                          }}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-12 items-center">
                      <span className="col-span-4 text-[#5E6C84]">
                        Reporter:
                      </span>
                      <div className="col-span-8 flex items-center gap-2 px-1.5">
                        <Avatar className="h-6 w-6">
                          {reporterUser?.avatarUrl && (
                            <AvatarImage
                              src={reporterUser.avatarUrl}
                              alt={getJiraUserTitle(reporterUser)}
                            />
                          )}
                          <AvatarFallback className="bg-[#172B4D] text-[10px] font-semibold text-white">
                            {reporterUser
                              ? getUserInitials(getJiraUserTitle(reporterUser))
                              : "?"}
                          </AvatarFallback>
                        </Avatar>
                        <span className="truncate text-[#172B4D]">
                          {reporterUser
                            ? getJiraUserTitle(reporterUser)
                            : "Unknown"}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-12 items-center">
                      <span className="col-span-4 text-[#5E6C84]">Votes:</span>
                      <div className="col-span-8 flex items-center gap-2 px-1.5">
                        <span className="rounded bg-[#EBECF0] px-1.5 py-0.5 text-xs font-semibold text-[#172B4D]">
                          {votes}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !voted;
                            setVoted(next);
                            setVotes((v) => Math.max(0, v + (next ? 1 : -1)));
                          }}
                          className="cursor-pointer text-xs text-[#0052CC] hover:underline"
                        >
                          {voted ? "Remove vote" : "Vote for this issue"}
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-12 items-center">
                      <span className="col-span-4 text-[#5E6C84]">
                        Watchers:
                      </span>
                      <div className="col-span-8 flex items-center gap-2 px-1.5">
                        <span className="rounded bg-[#EBECF0] px-1.5 py-0.5 text-xs font-semibold text-[#172B4D]">
                          {selectedIssue.watchers}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !watching;
                            setWatching(next);
                            void commitIssue({
                              ...selectedIssue,
                              watchers: Math.max(
                                0,
                                selectedIssue.watchers + (next ? 1 : -1),
                              ),
                            });
                          }}
                          className="cursor-pointer text-xs text-[#0052CC] hover:underline"
                        >
                          {watching ? "Stop watching" : "Start watching"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="border-b border-[#DFE1E6] pb-1 text-[14px] font-semibold text-[#172B4D]">
                    Dates
                  </h3>
                  <div className="mt-3 space-y-2 text-[13px]">
                    <div className="grid grid-cols-12">
                      <span className="col-span-4 text-[#5E6C84]">
                        Created:
                      </span>
                      <span className="col-span-8 text-[#172B4D]">
                        {selectedIssue.createdAgo}
                      </span>
                    </div>
                    <div className="grid grid-cols-12">
                      <span className="col-span-4 text-[#5E6C84]">
                        Updated:
                      </span>
                      <span className="col-span-8 text-[#172B4D]">
                        {selectedIssue.updatedAgo}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="border-b border-[#DFE1E6] pb-1 text-[14px] font-semibold text-[#172B4D]">
                    Agile
                  </h3>
                  <div className="mt-2.5 flex items-center gap-1.5 text-xs text-[#0052CC]">
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Find on a board</span>
                  </div>
                </div>

                {assigneeUser && (
                  <div className="hidden">
                    <MoreHorizontal />
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
