"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  GitBranch,
  Link2,
  MoreHorizontal,
  Paperclip,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent } from "@/components/ui/dialog";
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
import { IssueDetailHeader } from "./IssueDetailHeader";
import { IssueAttachmentsSection } from "./IssueAttachmentsSection";
import { IssueActivitySection } from "./IssueActivitySection";
import { IssueDetailsSidebar } from "./IssueDetailsSidebar";
import { getJiraUserTitle, type JiraPickerUser } from "./JiraUserPicker";
import {
  getStatusBadgeClass,
  type ActivityFilterTab,
  type DetailFieldKey,
  type IssueActivityEntry,
  type IssueAttachmentItem,
  type IssueDetailData,
  type IssuePriorityOption,
  type LinkedIssueItem,
  type WorkflowStatusOption,
} from "./issue-detail.types";

interface IssueDetailModalProps {
  issue: IssueDetailData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdateIssue: (updated: IssueDetailData) => void | Promise<void>;
}

const LINK_RELATIONS = ["is blocked by", "blocks", "relates to", "duplicates"];

function unwrapList<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.items)) return obj.items as T[];
    if (Array.isArray(obj.data)) return obj.data as T[];
  }
  return [];
}

export function IssueDetailModal({
  issue,
  open,
  onOpenChange,
  onUpdateIssue,
}: IssueDetailModalProps) {
  const [draft, setDraft] = useState<IssueDetailData | null>(issue);
  const [users, setUsers] = useState<JiraPickerUser[]>([]);
  const [currentUser, setCurrentUser] = useState<JiraPickerUser | null>(null);
  const [statuses, setStatuses] = useState<WorkflowStatusOption[]>([]);

  const [editingTitle, setEditingTitle] = useState(false);
  const [editingDesc, setEditingDesc] = useState(false);
  const [activityTab, setActivityTab] = useState<ActivityFilterTab>("Work log");
  const [newestFirst, setNewestFirst] = useState(true);

  const [commentInput, setCommentInput] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");

  const [worklogOpen, setWorklogOpen] = useState(false);
  const [worklogLogged, setWorklogLogged] = useState("1h");
  const [worklogRemaining, setWorklogRemaining] = useState("2h");
  const [worklogComment, setWorklogComment] = useState("");

  const [pinnedBannerVisible, setPinnedBannerVisible] = useState(true);
  const [pinnedFields, setPinnedFields] = useState<DetailFieldKey[]>([]);
  const [hiddenFields, setHiddenFields] = useState<DetailFieldKey[]>([]);
  const [hideEmptyFields, setHideEmptyFields] = useState(false);

  const [addingChild, setAddingChild] = useState(false);
  const [newChildTitle, setNewChildTitle] = useState("");

  const [addingLink, setAddingLink] = useState(false);
  const [linkRelation, setLinkRelation] = useState("is blocked by");
  const [linkKey, setLinkKey] = useState("");
  const [linkTitle, setLinkTitle] = useState("");

  const [liked, setLiked] = useState(false);
  const [watching, setWatching] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [summaryNote, setSummaryNote] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const commentInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(issue ? { ...issue, attachments: issue.attachments ?? [] } : null);
    setEditingTitle(false);
    setEditingDesc(false);
    setAddingChild(false);
    setAddingLink(false);
    setWorklogOpen(false);
    setEditingCommentId(null);
    setSummaryNote(null);
    setApiError(null);
  }, [issue]);

  useEffect(() => {
    if (!open || !issue?.id) return;
    let cancelled = false;

    const loadApiData = async () => {
      setSyncing(true);
      setApiError(null);
      try {
        const [detailRes, commentsRes, worklogsRes, usersRes, meRes] =
          await Promise.allSettled([
            container.useCases.getIssue.execute(issue.id),
            container.useCases.issueComments.list(issue.id),
            container.useCases.issueWorklogs.list(issue.id),
            container.httpClient.get<
              JiraPickerUser[] | { items?: JiraPickerUser[] }
            >("/users"),
            container.httpClient.get<
              JiraPickerUser | { data?: JiraPickerUser }
            >("/users/me"),
          ]);

        if (cancelled) return;

        const loadedUsers =
          usersRes.status === "fulfilled"
            ? unwrapList<JiraPickerUser>(usersRes.value)
            : [];
        setUsers(loadedUsers);

        const meRaw =
          meRes.status === "fulfilled" && meRes.value
            ? ((meRes.value as { data?: JiraPickerUser }).data ??
              (meRes.value as JiraPickerUser))
            : null;
        setCurrentUser(meRaw?.id ? meRaw : (loadedUsers[0] ?? null));

        const userMap = new Map(loadedUsers.map((u) => [u.id, u]));

        const remoteIssue =
          detailRes.status === "fulfilled" && detailRes.value
            ? (detailRes.value as unknown as Record<string, unknown>)
            : null;
        const projectId =
          (remoteIssue?.projectId as string | undefined) ?? issue.projectId;

        let loadedStatuses: WorkflowStatusOption[] = [];
        if (projectId) {
          try {
            const columnsRaw =
              await container.useCases.getBoardColumns(projectId);
            const cols = unwrapList<{
              id?: string;
              statusId?: string;
              name?: string;
              title?: string;
              category?: string | null;
              statusCategory?: string | null;
              position?: number;
            }>(columnsRaw);

            loadedStatuses = cols
              .map((c, idx) => ({
                id: c.statusId ?? c.id ?? `col-${idx}`,
                name: c.name ?? c.title ?? "Status",
                category: c.category ?? c.statusCategory ?? null,
                position: c.position ?? idx,
              }))
              .filter((s) => Boolean(s.id && s.name));
          } catch {
            // Fallback nếu project chưa cấu hình board columns
          }
        }

        // Fallback 2: suy ra statuses từ issues của project nếu vẫn rỗng
        if (loadedStatuses.length === 0 && projectId) {
          try {
            const issuesRaw =
              await container.useCases.listIssues.execute(projectId);
            const projectIssues = unwrapList<{
              statusId?: string | null;
              statusName?: string | null;
              statusCategory?: string | null;
            }>(issuesRaw);

            const seen = new Map<string, WorkflowStatusOption>();
            for (const item of projectIssues) {
              if (
                item.statusId &&
                item.statusName &&
                !seen.has(item.statusId)
              ) {
                seen.set(item.statusId, {
                  id: item.statusId,
                  name: item.statusName,
                  category: item.statusCategory ?? null,
                });
              }
            }
            loadedStatuses = Array.from(seen.values());
          } catch {
            // Giữ trạng thái hiện tại của issue nếu không lấy được
          }
        }

        if (!cancelled && loadedStatuses.length > 0) {
          setStatuses(loadedStatuses);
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

        setDraft((prev) => {
          const base = prev ?? issue;
          const statusId =
            (remoteIssue?.statusId as string | null) ?? base.statusId ?? null;
          const matchedStatus = loadedStatuses.find((s) => s.id === statusId);
          return {
            ...base,
            projectId: projectId ?? base.projectId,
            key: (remoteIssue?.issueKey as string) ?? base.key,
            title: (remoteIssue?.summary as string) ?? base.title,
            description:
              (remoteIssue?.description as string | null) ?? base.description,
            dueDate: (remoteIssue?.dueDate as string | null) ?? base.dueDate,
            assigneeId:
              (remoteIssue?.assigneeId as string | null) ?? base.assigneeId,
            reporterId:
              (remoteIssue?.reporterId as string | null) ?? base.reporterId,
            statusId,
            statusName: matchedStatus?.name ?? base.statusName,
            statusCategory:
              matchedStatus?.category ??
              (remoteIssue?.statusCategory as string | null) ??
              base.statusCategory ??
              null,
            attachments: base.attachments ?? [],
            activities: [
              ...remoteComments,
              ...remoteWorklogs,
              ...base.activities.filter(
                (a) =>
                  !remoteComments.some((rc) => rc.id === a.id) &&
                  !remoteWorklogs.some((rw) => rw.id === a.id),
              ),
            ],
          };
        });
      } catch (err) {
        if (!cancelled) {
          setApiError(
            safeApiErrorMessage(err, "Failed to sync issue details."),
          );
        }
      } finally {
        if (!cancelled) setSyncing(false);
      }
    };

    void loadApiData();
    return () => {
      cancelled = true;
    };
  }, [open, issue]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (!isInput && (e.key === "m" || e.key === "M")) {
        e.preventDefault();
        setActivityTab("Comments");
        requestAnimationFrame(() => commentInputRef.current?.focus());
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const filteredActivities = useMemo(() => {
    if (!draft) return [];
    const list = draft.activities.filter((act) => {
      if (activityTab === "All") return true;
      if (activityTab === "Comments") return act.type === "comment";
      if (activityTab === "History") return act.type === "history";
      if (activityTab === "Work log") return act.type === "worklog";
      if (activityTab === "Approvals") return act.type === "approval";
      return true;
    });
    return newestFirst ? list : [...list].reverse();
  }, [draft, activityTab, newestFirst]);

  if (!draft) return null;

  const actorDisplayName = currentUser ? getJiraUserTitle(currentUser) : "User";

  const commit = (next: IssueDetailData) => {
    const stamped: IssueDetailData = { ...next, updatedAgo: "Just now" };
    setDraft(stamped);
    void onUpdateIssue(stamped);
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
      actorName: actorDisplayName,
      actorAvatarUrl: currentUser?.avatarUrl ?? null,
      timeAgo: "Just now",
      summary,
      fromValue,
      toValue,
    },
    ...base.activities,
  ];

  const handleSaveTitleOrDesc = async (title: string, description: string) => {
    const cleanTitle = title.trim() || draft.title;
    commit({ ...draft, title: cleanTitle, description });
    try {
      setSyncing(true);
      await container.useCases.updateIssue.execute(draft.id, {
        summary: cleanTitle,
        description: description || undefined,
      });
    } catch (err) {
      setApiError(safeApiErrorMessage(err, "Failed to update issue."));
    } finally {
      setSyncing(false);
    }
  };

  const handleTransitionStatus = async (status: WorkflowStatusOption) => {
    commit({
      ...draft,
      statusId: status.id,
      statusName: status.name,
      statusCategory: status.category ?? draft.statusCategory ?? null,
      activities: appendHistory(
        draft,
        "changed the Status",
        draft.statusName,
        status.name,
      ),
    });
    try {
      setSyncing(true);
      await container.useCases.transitionIssue.execute(draft.id, status.id);
    } catch (err) {
      setApiError(safeApiErrorMessage(err, "Failed to transition status."));
    } finally {
      setSyncing(false);
    }
  };

  const handleAttachFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const added: IssueAttachmentItem[] = files.map((file) => ({
      id: crypto.randomUUID(),
      name: file.name,
      url: URL.createObjectURL(file),
      mimeType: file.type,
      sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      uploadedAgo: "Just now",
      isImage: file.type.startsWith("image/"),
    }));

    commit({
      ...draft,
      attachments: [...draft.attachments, ...added],
      activities: appendHistory(
        draft,
        `attached ${files.map((f) => f.name).join(", ")}`,
      ),
    });
    e.target.value = "";
  };

  const handleAddComment = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = commentInput.trim();
    if (!trimmed) return;

    const tempId = crypto.randomUUID();
    const entry: IssueActivityEntry = {
      id: tempId,
      type: "comment",
      actorId: currentUser?.id ?? null,
      actorName: actorDisplayName,
      actorAvatarUrl: currentUser?.avatarUrl ?? null,
      timeAgo: "Just now",
      summary: "added a comment",
      commentText: trimmed,
      canEditDelete: true,
    };

    commit({ ...draft, activities: [entry, ...draft.activities] });
    setCommentInput("");

    try {
      const created = (await container.useCases.issueComments.create(
        draft.id,
        trimmed,
      )) as { id?: string } | null;
      if (created?.id) {
        setDraft((prev) =>
          prev
            ? {
                ...prev,
                activities: prev.activities.map((a) =>
                  a.id === tempId ? { ...a, id: created.id! } : a,
                ),
              }
            : prev,
        );
      }
    } catch (err) {
      setApiError(safeApiErrorMessage(err, "Failed to save comment."));
    }
  };

  const handleLogWork = async (e: React.FormEvent) => {
    e.preventDefault();
    const entry: IssueActivityEntry = {
      id: crypto.randomUUID(),
      type: "worklog",
      actorId: currentUser?.id ?? null,
      actorName: actorDisplayName,
      actorAvatarUrl: currentUser?.avatarUrl ?? null,
      timeAgo: "Just now",
      summary: `logged ${worklogLogged.trim() || "30m"}`,
      commentText: worklogComment.trim() || undefined,
      canEditDelete: true,
    };

    commit({
      ...draft,
      timeTracking: {
        ...draft.timeTracking,
        loggedText: worklogLogged.trim() || draft.timeTracking.loggedText,
        remainingText:
          worklogRemaining.trim() || draft.timeTracking.remainingText,
        progressPercent: Math.min(100, draft.timeTracking.progressPercent + 15),
      },
      activities: [entry, ...draft.activities],
    });
    setWorklogComment("");
    setWorklogOpen(false);
    setActivityTab("Work log");
  };

  const handleAddChildIssue = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newChildTitle.trim();
    if (!trimmed) return;
    const prefix = draft.key.split("-")[0] || "ISS";
    const defaultStatus = statuses[0];
    const child = {
      id: crypto.randomUUID(),
      key: `${prefix}-${draft.childIssues.length + 10}`,
      title: trimmed,
      statusName: defaultStatus?.name ?? "To Do",
      statusCategory: defaultStatus?.category ?? "TO_DO",
      priority: "Medium" as IssuePriorityOption,
      assigneeId: currentUser?.id ?? null,
      done: false,
    };
    commit({
      ...draft,
      childIssues: [...draft.childIssues, child],
      activities: appendHistory(draft, `added child issue ${child.key}`),
    });
    setNewChildTitle("");
    setAddingChild(false);
  };

  const handleAddLinkedIssue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkKey.trim() || !linkTitle.trim()) return;
    const defaultStatus = statuses[0];
    const linked: LinkedIssueItem = {
      id: crypto.randomUUID(),
      key: linkKey.trim().toUpperCase(),
      relation: linkRelation,
      title: linkTitle.trim(),
      statusName: defaultStatus?.name ?? "To Do",
      statusCategory: defaultStatus?.category ?? "TO_DO",
      priority: "Medium",
      assigneeId: null,
    };
    commit({
      ...draft,
      linkedIssues: [...draft.linkedIssues, linked],
      activities: appendHistory(
        draft,
        `linked ${linked.key} (${linkRelation})`,
      ),
    });
    setLinkKey("");
    setLinkTitle("");
    setAddingLink(false);
  };

  const doneChildren = draft.childIssues.filter((c) => c.done).length;
  const childPercent =
    draft.childIssues.length > 0
      ? Math.round((doneChildren / draft.childIssues.length) * 100)
      : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex h-[92vh] max-h-[920px] w-[94vw] min-w-[1220px] flex-col overflow-hidden rounded-[6px] border border-[#DFE1E6] bg-white p-0 shadow-2xl"
      >
        <IssueDetailHeader
          issueKey={draft.key}
          watchers={draft.watchers}
          likes={draft.likes}
          watching={watching}
          liked={liked}
          copiedLink={copiedLink}
          syncing={syncing}
          onToggleWatch={() => {
            const next = !watching;
            setWatching(next);
            commit({
              ...draft,
              watchers: Math.max(0, draft.watchers + (next ? 1 : -1)),
            });
          }}
          onToggleLike={() => {
            const next = !liked;
            setLiked(next);
            commit({
              ...draft,
              likes: Math.max(0, draft.likes + (next ? 1 : -1)),
            });
          }}
          onCopyLink={() => {
            if (typeof window === "undefined") return;
            void navigator.clipboard.writeText(window.location.href);
            setCopiedLink(true);
            setTimeout(() => setCopiedLink(false), 1800);
          }}
          onOpenWorklog={() => {
            setActivityTab("Work log");
            setWorklogOpen(true);
          }}
          onApprove={() => {
            setActivityTab("Approvals");
            commit({
              ...draft,
              activities: [
                {
                  id: crypto.randomUUID(),
                  type: "approval",
                  actorId: currentUser?.id ?? null,
                  actorName: actorDisplayName,
                  actorAvatarUrl: currentUser?.avatarUrl ?? null,
                  timeAgo: "Just now",
                  summary: "approved this issue",
                  toValue: "Approved",
                },
                ...draft.activities,
              ],
            });
          }}
          onClose={() => onOpenChange(false)}
        />

        {apiError && (
          <div className="mx-7 mt-3 rounded-[3px] border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
            {apiError}
          </div>
        )}

        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto px-7 pt-5 pb-7 lg:grid-cols-12 lg:gap-8 lg:overflow-hidden">
          <div className="min-w-0 overflow-y-auto pr-2 lg:col-span-7">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
              multiple
              className="hidden"
              onChange={handleAttachFiles}
            />

            {editingTitle ? (
              <Input
                autoFocus
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                onBlur={() => {
                  setEditingTitle(false);
                  void handleSaveTitleOrDesc(draft.title, draft.description);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    setEditingTitle(false);
                    void handleSaveTitleOrDesc(draft.title, draft.description);
                  }
                }}
                className="h-10 rounded-[3px] text-xl font-semibold text-[#172B4D]"
              />
            ) : (
              <h2
                onClick={() => setEditingTitle(true)}
                className="cursor-pointer rounded-[3px] px-1.5 py-1 text-[24px] leading-snug font-semibold tracking-tight text-[#172B4D] hover:bg-[#F4F5F7]"
              >
                {draft.title}
              </h2>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 gap-1.5 rounded-[3px] bg-[#F1F2F4] px-3 text-[13px] font-medium text-[#42526E] hover:bg-[#EBECF0]"
              >
                <Paperclip className="h-3.5 w-3.5" />
                Attach
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setAddingChild((v) => !v)}
                className="h-8 gap-1.5 rounded-[3px] bg-[#F1F2F4] px-3 text-[13px] font-medium text-[#42526E] hover:bg-[#EBECF0]"
              >
                <GitBranch className="h-3.5 w-3.5" />
                Add a child issue
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="h-8 gap-1.5 rounded-[3px] bg-[#F1F2F4] px-3 text-[13px] font-medium text-[#42526E] hover:bg-[#EBECF0]"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    Link issue
                    <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="rounded-[4px]">
                  {LINK_RELATIONS.map((rel) => (
                    <DropdownMenuItem
                      key={rel}
                      onClick={() => {
                        setLinkRelation(rel);
                        setAddingLink(true);
                      }}
                    >
                      {rel}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                onClick={() => {
                  setActivityTab("Work log");
                  setWorklogOpen(true);
                }}
                className="h-8 w-8 rounded-[3px] bg-[#F1F2F4] text-[#42526E] hover:bg-[#EBECF0]"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-6">
              <h3 className="px-1.5 text-[14px] font-semibold text-[#172B4D]">
                Description
              </h3>
              {editingDesc ? (
                <div className="mt-2 space-y-2 px-1.5">
                  <textarea
                    autoFocus
                    rows={4}
                    value={draft.description}
                    onChange={(e) =>
                      setDraft({ ...draft, description: e.target.value })
                    }
                    placeholder="Add a description..."
                    className="w-full rounded-[3px] border border-[#2684FF] bg-white p-2.5 text-[13px] text-[#172B4D] focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setEditingDesc(false);
                        void handleSaveTitleOrDesc(
                          draft.title,
                          draft.description,
                        );
                      }}
                      className="h-7 rounded-[3px] bg-[#0052CC] px-3 text-xs text-white hover:bg-[#0747A6]"
                    >
                      Save
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingDesc(false)}
                      className="h-7 rounded-[3px] px-2.5 text-xs"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => setEditingDesc(true)}
                  className="mt-1.5 cursor-pointer rounded-[3px] px-1.5 py-2 text-[13px] text-[#5E6C84] hover:bg-[#F4F5F7]"
                >
                  {draft.description || "Add a description..."}
                </div>
              )}
            </div>

            <IssueAttachmentsSection
              attachments={draft.attachments}
              onRemove={(id) =>
                commit({
                  ...draft,
                  attachments: draft.attachments.filter((a) => a.id !== id),
                })
              }
            />

            {(draft.childIssues.length > 0 || addingChild) && (
              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-semibold text-[#172B4D]">
                    Child issues
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-[3px] bg-[#E9F2FF] px-2 py-0.5 text-[11px] font-semibold text-[#0052CC]">
                    <Sparkles className="h-3 w-3" />
                    {childPercent}% Done
                  </span>
                </div>
                {addingChild && (
                  <form
                    onSubmit={handleAddChildIssue}
                    className="mt-2 flex gap-2"
                  >
                    <Input
                      autoFocus
                      value={newChildTitle}
                      onChange={(e) => setNewChildTitle(e.target.value)}
                      placeholder="What needs to be done?"
                      className="h-8 rounded-[3px] text-[13px]"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      className="h-8 rounded-[3px] bg-[#0052CC] text-white"
                    >
                      Add
                    </Button>
                  </form>
                )}
                {draft.childIssues.length > 0 && (
                  <div className="mt-2 divide-y divide-[#EBECF0] rounded-[3px] border border-[#DFE1E6] bg-white">
                    {draft.childIssues.map((child) => (
                      <div
                        key={child.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-[13px]"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <Checkbox
                            checked={child.done}
                            onCheckedChange={(checked) => {
                              const done = Boolean(checked);
                              const targetStatus = done
                                ? statuses.find(
                                    (s) =>
                                      (s.category ?? "").toUpperCase() ===
                                      "DONE",
                                  )
                                : statuses[0];
                              commit({
                                ...draft,
                                childIssues: draft.childIssues.map((c) =>
                                  c.id === child.id
                                    ? {
                                        ...c,
                                        done,
                                        statusName:
                                          targetStatus?.name ?? c.statusName,
                                        statusCategory:
                                          targetStatus?.category ??
                                          c.statusCategory,
                                      }
                                    : c,
                                ),
                              });
                            }}
                            className="rounded-[2px]"
                          />
                          <span className="text-xs font-medium text-[#0052CC]">
                            {child.key}
                          </span>
                          <span
                            className={cn(
                              "truncate text-[#172B4D]",
                              child.done && "text-[#5E6C84] line-through",
                            )}
                          >
                            {child.title}
                          </span>
                        </div>
                        <Badge
                          variant="secondary"
                          className={cn(
                            "rounded-[3px] px-1.5 py-0.5 text-[10px] font-bold uppercase",
                            getStatusBadgeClass(child.statusCategory),
                          )}
                        >
                          {child.statusName}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {(draft.linkedIssues.length > 0 || addingLink) && (
              <div className="mt-6">
                <h3 className="text-[14px] font-semibold text-[#172B4D]">
                  Linked issues
                </h3>
                {addingLink && (
                  <form
                    onSubmit={handleAddLinkedIssue}
                    className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-12"
                  >
                    <select
                      value={linkRelation}
                      onChange={(e) => setLinkRelation(e.target.value)}
                      className="h-8 rounded-[3px] border border-[#DFE1E6] bg-white px-2 text-xs sm:col-span-4"
                    >
                      {LINK_RELATIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <Input
                      value={linkKey}
                      onChange={(e) => setLinkKey(e.target.value)}
                      placeholder="KEY-2"
                      className="h-8 rounded-[3px] text-xs sm:col-span-3"
                    />
                    <Input
                      value={linkTitle}
                      onChange={(e) => setLinkTitle(e.target.value)}
                      placeholder="Summary"
                      className="h-8 rounded-[3px] text-xs sm:col-span-3"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      className="h-8 rounded-[3px] bg-[#0052CC] text-xs text-white sm:col-span-2"
                    >
                      Link
                    </Button>
                  </form>
                )}
                {draft.linkedIssues.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    {draft.linkedIssues.map((link) => (
                      <div
                        key={link.id}
                        className="flex items-center justify-between gap-2 rounded-[3px] border border-[#DFE1E6] bg-white px-3 py-2 text-[13px]"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="text-[11px] text-[#5E6C84]">
                            {link.relation}
                          </span>
                          <span className="text-xs font-medium text-[#0052CC]">
                            {link.key}
                          </span>
                          <span className="truncate text-[#172B4D]">
                            {link.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="secondary"
                            className={cn(
                              "rounded-[3px] px-1.5 py-0.5 text-[10px] font-bold uppercase",
                              getStatusBadgeClass(link.statusCategory),
                            )}
                          >
                            {link.statusName}
                          </Badge>
                          <button
                            type="button"
                            onClick={() =>
                              commit({
                                ...draft,
                                linkedIssues: draft.linkedIssues.filter(
                                  (x) => x.id !== link.id,
                                ),
                              })
                            }
                            className="text-[#5E6C84] hover:text-[#BF2600]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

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
                  `${draft.key} is currently ${draft.statusName} with ${draft.activities.length} activity entries and ${draft.attachments.length} attachments.`,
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
                commit({
                  ...draft,
                  activities: draft.activities.map((a) =>
                    a.id === id ? { ...a, commentText: trimmed } : a,
                  ),
                });
                setEditingCommentId(null);
                void container.useCases.issueComments
                  .update(draft.id, id, trimmed)
                  .catch((err) =>
                    setApiError(
                      safeApiErrorMessage(err, "Failed to update comment."),
                    ),
                  );
              }}
              onCancelEditComment={() => setEditingCommentId(null)}
              onDeleteActivity={(id) => {
                const target = draft.activities.find((a) => a.id === id);
                commit({
                  ...draft,
                  activities: draft.activities.filter((a) => a.id !== id),
                });
                if (target?.type === "comment") {
                  void container.useCases.issueComments
                    .remove(draft.id, id)
                    .catch((err) =>
                      setApiError(
                        safeApiErrorMessage(err, "Failed to delete comment."),
                      ),
                    );
                }
              }}
              onToggleWorklogForm={setWorklogOpen}
              onChangeWorklogLogged={setWorklogLogged}
              onChangeWorklogRemaining={setWorklogRemaining}
              onChangeWorklogComment={setWorklogComment}
              onSubmitWorklog={(e) => void handleLogWork(e)}
              onApprove={() => {
                setActivityTab("Approvals");
                commit({
                  ...draft,
                  activities: [
                    {
                      id: crypto.randomUUID(),
                      type: "approval",
                      actorId: currentUser?.id ?? null,
                      actorName: actorDisplayName,
                      actorAvatarUrl: currentUser?.avatarUrl ?? null,
                      timeAgo: "Just now",
                      summary: "approved this issue",
                      toValue: "Approved",
                    },
                    ...draft.activities,
                  ],
                });
              }}
              onRequestChanges={() => {
                setActivityTab("Approvals");
                commit({
                  ...draft,
                  activities: [
                    {
                      id: crypto.randomUUID(),
                      type: "approval",
                      actorId: currentUser?.id ?? null,
                      actorName: actorDisplayName,
                      actorAvatarUrl: currentUser?.avatarUrl ?? null,
                      timeAgo: "Just now",
                      summary: "requested changes",
                      toValue: "Changes requested",
                    },
                    ...draft.activities,
                  ],
                });
              }}
            />
          </div>

          <IssueDetailsSidebar
            draft={draft}
            statuses={statuses}
            users={users}
            currentUser={currentUser}
            pinnedBannerVisible={pinnedBannerVisible}
            pinnedFields={pinnedFields}
            hiddenFields={hiddenFields}
            hideEmptyFields={hideEmptyFields}
            onDismissPinnedBanner={() => setPinnedBannerVisible(false)}
            onTogglePinField={(key) => {
              setPinnedBannerVisible(true);
              setPinnedFields((prev) =>
                prev.includes(key)
                  ? prev.filter((x) => x !== key)
                  : [...prev, key],
              );
            }}
            onToggleHideField={(key) =>
              setHiddenFields((prev) =>
                prev.includes(key)
                  ? prev.filter((x) => x !== key)
                  : [...prev, key],
              )
            }
            onToggleHideEmpty={() => setHideEmptyFields((v) => !v)}
            onShowAllFields={() => {
              setHiddenFields([]);
              setHideEmptyFields(false);
            }}
            onTransitionStatus={(st) => void handleTransitionStatus(st)}
            onChangeAssignee={(assigneeId) => {
              const nextUser = users.find((u) => u.id === assigneeId);
              const prevUser = users.find((u) => u.id === draft.assigneeId);
              commit({
                ...draft,
                assigneeId,
                activities: appendHistory(
                  draft,
                  "updated the Assignee",
                  prevUser ? getJiraUserTitle(prevUser) : "Unassigned",
                  nextUser ? getJiraUserTitle(nextUser) : "Unassigned",
                ),
              });
              void container.useCases.updateIssue
                .execute(draft.id, { assigneeId: assigneeId ?? undefined })
                .catch((err) =>
                  setApiError(
                    safeApiErrorMessage(err, "Failed to update assignee."),
                  ),
                );
            }}
            onChangePriority={(priority) =>
              commit({
                ...draft,
                priority,
                activities: appendHistory(
                  draft,
                  "changed the Priority",
                  draft.priority,
                  priority,
                ),
              })
            }
            onAddLabel={(label) =>
              commit({
                ...draft,
                labels: draft.labels.includes(label)
                  ? draft.labels
                  : [...draft.labels, label],
              })
            }
            onRemoveLabel={(label) =>
              commit({
                ...draft,
                labels: draft.labels.filter((x) => x !== label),
              })
            }
            onChangeDueDate={(dueDate) => commit({ ...draft, dueDate })}
            onToggleIncludeChildren={(includeChildIssues) =>
              commit({
                ...draft,
                timeTracking: { ...draft.timeTracking, includeChildIssues },
              })
            }
            onChangeStartDate={(startDate) => commit({ ...draft, startDate })}
            onChangeCategory={(category) => commit({ ...draft, category })}
            onChangeTeam={(team) => commit({ ...draft, team })}
            onOpenWorklog={() => {
              setActivityTab("Work log");
              setWorklogOpen(true);
            }}
            onApprove={() => {
              setActivityTab("Approvals");
              commit({
                ...draft,
                activities: [
                  {
                    id: crypto.randomUUID(),
                    type: "approval",
                    actorId: currentUser?.id ?? null,
                    actorName: actorDisplayName,
                    actorAvatarUrl: currentUser?.avatarUrl ?? null,
                    timeAgo: "Just now",
                    summary: "approved this issue",
                    toValue: "Approved",
                  },
                  ...draft.activities,
                ],
              });
            }}
            onCopyLink={() => {
              if (typeof window === "undefined") return;
              void navigator.clipboard.writeText(window.location.href);
              setCopiedLink(true);
              setTimeout(() => setCopiedLink(false), 1800);
            }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
