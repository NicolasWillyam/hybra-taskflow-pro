"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import type { WorkItemStatus } from "@/domain/board/work-item";
import { cn } from "@/lib/utils";
import { container } from "@/infrastructure/config/container";
import { safeApiErrorMessage } from "@/infrastructure/http/safe-api-error-message";
import {
  getJiraUserTitle,
  JiraUserPicker,
  type JiraPickerUser,
} from "../board/issue-detail/JiraUserPicker";
import {
  getStatusBadgeClass,
  getUserInitials,
  type IssueDetailData,
  type IssuePriorityOption,
} from "../board/issue-detail/issue-detail.types";
import { JiraDateTimePicker } from "../ui/DateTimePicker";
import { IssueTypeIcon, PriorityIcon } from "@/shared/helpers/IssueTypeIcon";
import { getJiraStatusBadgeClass } from "@/shared/helpers/getStatusBadgeClass";

interface ProjectOption {
  id: string;
  key?: string;
  name: string;
}

interface StatusOption {
  id: string;
  name: string;
  category?: string | null;
}

interface IssueTypeOption {
  id: string;
  name: string;
  iconUrl?: string | null;
}

export interface CreateIssueModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  projectTitle: string;
  defaultStatus?: WorkItemStatus;
  issueNumber?: number;
  onCreated: (
    workItemStatus: WorkItemStatus,
    detail: IssueDetailData,
    targetProjectId?: string,
  ) => void;
}

const PRIORITIES: IssuePriorityOption[] = ["Highest", "High", "Medium", "Low"];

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

function normalizeCategory(category?: string | null): string {
  if (!category) return "";
  return category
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

function toDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

async function loadProjectsList(
  fallbackProjectId: string,
  fallbackProjectTitle: string,
): Promise<ProjectOption[]> {
  try {
    const raw = await container.useCases.getProjects.execute();
    const list = unwrapList<ProjectOption>(raw).filter((p) =>
      Boolean(p?.id && p?.name),
    );
    if (list.length > 0) return list;
  } catch {
    // Fallback sang project hiện tại
  }

  return [{ id: fallbackProjectId, name: fallbackProjectTitle }];
}

async function loadProjectStatuses(projectId: string): Promise<StatusOption[]> {
  try {
    const colsRaw = await container.useCases.getBoardColumns(projectId);
    const cols = unwrapList<{
      id?: string;
      statusId?: string;
      name?: string;
      title?: string;
      category?: string | null;
      statusCategory?: string | null;
    }>(colsRaw);

    const mapped = cols
      .map((c, idx) => ({
        id: c.statusId ?? c.id ?? `status-${idx}`,
        name: (c.name ?? c.title ?? "Status").trim(),
        category: c.category ?? c.statusCategory ?? null,
      }))
      .filter((s) => Boolean(s.id && s.name));

    if (mapped.length > 0) return mapped;
  } catch {
    // Fallback sang issues của project
  }

  try {
    const issuesRaw = await container.useCases.listIssues.execute(projectId, {
      offset: 0,
      limit: 50,
    });
    const map = new Map<string, StatusOption>();
    for (const item of unwrapList<{
      statusId?: string | null;
      statusName?: string | null;
      statusCategory?: string | null;
    }>(issuesRaw)) {
      if (item.statusId && item.statusName && !map.has(item.statusId)) {
        map.set(item.statusId, {
          id: item.statusId,
          name: item.statusName,
          category: item.statusCategory ?? null,
        });
      }
    }
    return Array.from(map.values());
  } catch {
    return [];
  }
}

async function loadIssueTypes(projectId: string): Promise<IssueTypeOption[]> {
  const endpoints = [
    `/projects/${encodeURIComponent(projectId)}/issue-types`,
    "/issue-types",
  ];

  for (const url of endpoints) {
    try {
      const raw = await container.httpClient.get<
        | IssueTypeOption[]
        | { items?: IssueTypeOption[]; data?: IssueTypeOption[] }
      >(url);
      const list = unwrapList<IssueTypeOption>(raw).filter((t) =>
        Boolean(t?.id && t?.name),
      );
      if (list.length > 0) return list;
    } catch {
      // Thử endpoint tiếp theo
    }
  }

  return [
    { id: "TASK", name: "Task" },
    { id: "BUG", name: "Bug" },
    { id: "STORY", name: "Story" },
  ];
}

export function CreateIssueModal({
  open,
  onOpenChange,
  projectId,
  projectTitle,
  defaultStatus = "TODO",
  issueNumber = 1,
  onCreated,
}: CreateIssueModalProps) {
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState(projectId);

  const [issueTypes, setIssueTypes] = useState<IssueTypeOption[]>([]);
  const [selectedIssueTypeId, setSelectedIssueTypeId] = useState<string>("");

  const [statuses, setStatuses] = useState<StatusOption[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<StatusOption | null>(
    null,
  );

  const [users, setUsers] = useState<JiraPickerUser[]>([]);
  const [currentUser, setCurrentUser] = useState<JiraPickerUser | null>(null);
  const [assigneeId, setAssigneeId] = useState<string | null>(null);

  const [priority, setPriority] = useState<IssuePriorityOption>("Medium");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [startDateTime, setStartDateTime] = useState("");
  const [dueDateTime, setDueDateTime] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return toDateTimeInputValue(d);
  });

  const [createAnother, setCreateAnother] = useState(false);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load projects & users khi mở modal
  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setSelectedProjectId(projectId);
    setSummary("");
    setDescription("");
    setPriority("Medium");
    setErrorMsg(null);

    void Promise.allSettled([
      loadProjectsList(projectId, projectTitle),
      container.httpClient.get<JiraPickerUser[] | { items?: JiraPickerUser[] }>(
        "/users",
      ),
      container.httpClient.get<JiraPickerUser | { data?: JiraPickerUser }>(
        "/users/me",
      ),
    ]).then(([projRes, usersRes, meRes]) => {
      if (cancelled) return;

      if (projRes.status === "fulfilled") {
        setProjects(projRes.value);
      }

      const loadedUsers =
        usersRes.status === "fulfilled"
          ? unwrapList<JiraPickerUser>(usersRes.value)
          : [];
      setUsers(loadedUsers);

      const me =
        meRes.status === "fulfilled"
          ? unwrapObject<JiraPickerUser>(meRes.value)
          : null;
      const resolvedMe = me?.id ? me : (loadedUsers[0] ?? null);
      setCurrentUser(resolvedMe);
      setAssigneeId(resolvedMe?.id ?? null);
    });

    return () => {
      cancelled = true;
    };
  }, [open, projectId, projectTitle]);

  // Load statuses & issue types theo project đang chọn
  useEffect(() => {
    if (!open || !selectedProjectId) return;

    let cancelled = false;
    setLoadingMeta(true);

    void Promise.all([
      loadProjectStatuses(selectedProjectId),
      loadIssueTypes(selectedProjectId),
    ])
      .then(([loadedStatuses, loadedTypes]) => {
        if (cancelled) return;

        setStatuses(loadedStatuses);
        const preferredStatus =
          loadedStatuses.find(
            (s) => categoryToWorkItemStatus(s.category) === defaultStatus,
          ) ??
          loadedStatuses[0] ??
          null;
        setSelectedStatus(preferredStatus);

        setIssueTypes(loadedTypes);
        setSelectedIssueTypeId((prev) =>
          loadedTypes.some((t) => t.id === prev)
            ? prev
            : (loadedTypes[0]?.id ?? ""),
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingMeta(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, selectedProjectId, defaultStatus]);

  const selectedProject = useMemo(
    () =>
      projects.find((p) => p.id === selectedProjectId) ?? {
        id: selectedProjectId,
        name: projectTitle,
      },
    [projects, selectedProjectId, projectTitle],
  );

  const selectedIssueType = useMemo(
    () => issueTypes.find((t) => t.id === selectedIssueTypeId) ?? null,
    [issueTypes, selectedIssueTypeId],
  );

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedSummary = summary.trim();
    if (!trimmedSummary) {
      setErrorMsg("Summary is required.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const statusCategory =
      normalizeCategory(selectedStatus?.category) ||
      (defaultStatus === "DONE"
        ? "DONE"
        : defaultStatus === "IN_PROGRESS"
          ? "IN_PROGRESS"
          : "TO_DO");
    const workItemStatus = categoryToWorkItemStatus(statusCategory);
    const dueDateIso = dueDateTime ? dueDateTime.slice(0, 10) : null;

    try {
      const created = (await container.useCases.createIssue.execute(
        selectedProjectId,
        {
          summary: trimmedSummary,
          description: description.trim() || undefined,
          issueTypeId: selectedIssueTypeId || undefined,
          statusId: selectedStatus?.id,
          assigneeId: assigneeId ?? undefined,
          reporterId: currentUser?.id,
          dueDate: dueDateIso ?? undefined,
        },
      )) as {
        id?: string;
        key?: string;
        issueKey?: string;
        issueNumber?: number;
        statusId?: string | null;
        createdAt?: string;
        updatedAt?: string;
      } | null;

      const prefix = (selectedProject.key || "ISS").toUpperCase();
      const num = created?.issueNumber ?? issueNumber;
      const issueKey = created?.key || created?.issueKey || `${prefix}-${num}`;

      const detail: IssueDetailData = {
        id: created?.id ?? crypto.randomUUID(),
        key: issueKey,
        projectId: selectedProjectId,
        statusId: created?.statusId ?? selectedStatus?.id ?? null,
        statusName: selectedStatus?.name ?? "To Do",
        statusCategory,
        title: trimmedSummary,
        description: description.trim(),
        assigneeId,
        reporterId: currentUser?.id ?? null,
        priority,
        labels: [],
        dueDate: dueDateIso,
        timeTracking: {
          loggedText: "",
          remainingText: "",
          progressPercent: 0,
          includeChildIssues: true,
        },
        startDate: startDateTime ? startDateTime.slice(0, 10) : null,
        category: selectedIssueType?.name ?? null,
        team: null,
        createdAgo: created?.createdAt ?? "Just now",
        updatedAgo: created?.updatedAt ?? "Just now",
        watchers: 1,
        likes: 0,
        childIssues: [],
        linkedIssues: [],
        attachments: [],
        activities: [],
      };

      onCreated(workItemStatus, detail, selectedProjectId);

      if (createAnother) {
        setSummary("");
        setDescription("");
      } else {
        onOpenChange(false);
      }
    } catch (err) {
      setErrorMsg(safeApiErrorMessage(err, "Failed to create issue."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-issue-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[6px] border border-[#DFE1E6] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#DFE1E6] px-6 py-4">
          <h2
            id="create-issue-title"
            className="text-[20px] font-semibold text-[#172B4D]"
          >
            Create issue
          </h2>
          <button
            type="button"
            onClick={() => !submitting && onOpenChange(false)}
            aria-label="Close modal"
            className="cursor-pointer rounded-[3px] p-1.5 text-[#5E6C84] hover:bg-[#F1F2F4] hover:text-[#172B4D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-6 py-5"
        >
          {/* Project & Issue Type */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#42526E]">
                Project <span className="text-[#DE350B]">*</span>
              </label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex h-9 w-full cursor-pointer items-center justify-between rounded-[3px] border border-[#DFE1E6] bg-white px-3 text-left text-[13px] text-[#172B4D] hover:bg-[#F7F8F9]"
                  >
                    <span className="truncate">{selectedProject.name}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#5E6C84]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  className="w-[var(--radix-dropdown-menu-trigger-width)] rounded-[4px]"
                >
                  {projects.map((p) => (
                    <DropdownMenuItem
                      key={p.id}
                      onClick={() => setSelectedProjectId(p.id)}
                      className="flex items-center justify-between"
                    >
                      <span className="truncate">{p.name}</span>
                      {p.id === selectedProjectId && (
                        <Check className="h-3.5 w-3.5 text-[#0052CC]" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#42526E]">
                Issue Type <span className="text-[#DE350B]">*</span>
              </label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    disabled={loadingMeta}
                    className="flex h-9 w-full cursor-pointer items-center justify-between rounded-[3px] border border-[#DFE1E6] bg-white px-3 text-left text-[13px] text-[#172B4D] hover:bg-[#F7F8F9]"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <IssueTypeIcon
                        name={selectedIssueType?.name ?? "Task"}
                        iconUrl={selectedIssueType?.iconUrl}
                      />
                      <span className="truncate">
                        {selectedIssueType?.name ??
                          (loadingMeta ? "Loading..." : "Task")}
                      </span>
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#5E6C84]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  className="w-[var(--radix-dropdown-menu-trigger-width)] rounded-[4px]"
                >
                  {issueTypes.map((type) => (
                    <DropdownMenuItem
                      key={type.id}
                      onClick={() => setSelectedIssueTypeId(type.id)}
                      className="flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <IssueTypeIcon
                          name={type.name}
                          iconUrl={type.iconUrl}
                        />
                        <span>{type.name}</span>
                      </span>
                      {type.id === selectedIssueTypeId && (
                        <Check className="h-3.5 w-3.5 text-[#0052CC]" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Status dropdown từ API */}
          <div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  disabled={loadingMeta}
                  className={cn(
                    "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[3px] px-2.5 text-[11px] font-bold tracking-wide uppercase",
                    getJiraStatusBadgeClass(
                      selectedStatus?.category,
                      selectedStatus?.name,
                    ) || getStatusBadgeClass(selectedStatus?.category ?? null),
                  )}
                >
                  <span>
                    {selectedStatus?.name ??
                      (loadingMeta ? "LOADING" : "TO DO")}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="min-w-[180px] rounded-[4px]"
              >
                {statuses.length > 0 ? (
                  statuses.map((st) => {
                    const active = selectedStatus?.id === st.id;
                    return (
                      <DropdownMenuItem
                        key={st.id}
                        onClick={() => setSelectedStatus(st)}
                        className="flex items-center justify-between"
                      >
                        <span
                          className={cn(
                            "rounded-[3px] px-2 py-0.5 text-[10px] font-bold uppercase",
                            getJiraStatusBadgeClass(st.category, st.name),
                          )}
                        >
                          {st.name}
                        </span>
                        {active && (
                          <Check className="h-3.5 w-3.5 text-[#0052CC]" />
                        )}
                      </DropdownMenuItem>
                    );
                  })
                ) : (
                  <DropdownMenuItem disabled>
                    No statuses from board
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Summary */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#42526E]">
              Summary <span className="text-[#DE350B]">*</span>
            </label>
            <Input
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Enter a short summary"
              required
              disabled={submitting}
              className="h-9 rounded-[3px] border-[#DFE1E6] text-[13px]"
            />
          </div>

          {/* Description */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#42526E]">
              Description
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a description..."
              disabled={submitting}
              className="w-full rounded-[3px] border border-[#DFE1E6] bg-white p-2.5 text-[13px] text-[#172B4D] focus:border-[#2684FF] focus:outline-none"
            />
          </div>

          {/* Assignee & Priority */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#42526E]">
                Assignee
              </label>
              <JiraUserPicker
                users={users}
                value={assigneeId}
                onChange={setAssigneeId}
                currentUser={currentUser}
                allowUnassigned
                showAssignToMe
                triggerClassName="h-9 rounded-[3px] border border-[#DFE1E6] bg-white px-2.5"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#42526E]">
                Priority
              </label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex h-9 w-full cursor-pointer items-center justify-between rounded-[3px] border border-[#DFE1E6] bg-white px-3 text-[13px] text-[#172B4D] hover:bg-[#F7F8F9]"
                  >
                    <span className="flex items-center gap-2">
                      <PriorityIcon priority={priority} />
                      <span>{priority}</span>
                    </span>
                    <ChevronDown className="h-4 w-4 text-[#5E6C84]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  className="w-[var(--radix-dropdown-menu-trigger-width)] rounded-[4px]"
                >
                  {PRIORITIES.map((p) => (
                    <DropdownMenuItem
                      key={p}
                      onClick={() => setPriority(p)}
                      className="flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2">
                        <PriorityIcon priority={p} />
                        <span>{p}</span>
                      </span>
                      {p === priority && (
                        <Check className="h-3.5 w-3.5 text-[#0052CC]" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#42526E]">
                Start date & time
              </label>
              <JiraDateTimePicker
                value={startDateTime}
                onChange={setStartDateTime}
                placeholder="Select start date & time"
                disabled={submitting}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#42526E]">
                Due date & time
              </label>
              <JiraDateTimePicker
                value={dueDateTime}
                onChange={setDueDateTime}
                placeholder="Select due date & time"
                disabled={submitting}
              />
            </div>
          </div>

          {/* Reporter (read-only từ API) */}
          <div className="flex items-center gap-2 text-xs text-[#5E6C84]">
            <span>Reporter:</span>
            <Avatar className="h-5 w-5">
              {currentUser?.avatarUrl && (
                <AvatarImage
                  src={currentUser.avatarUrl}
                  alt={getJiraUserTitle(currentUser)}
                />
              )}
              <AvatarFallback className="bg-[#172B4D] text-[9px] font-semibold text-white">
                {getUserInitials(getJiraUserTitle(currentUser))}
              </AvatarFallback>
            </Avatar>
            <span className="font-medium text-[#172B4D]">
              {getJiraUserTitle(currentUser)}
            </span>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-[3px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {errorMsg}
            </p>
          )}

          {/* Footer */}
          <div className="flex items-center justify-end border-t border-[#DFE1E6] pt-4">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                disabled={submitting}
                onClick={() => onOpenChange(false)}
                className="rounded-[3px]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting || loadingMeta}
                className="rounded-[3px] bg-[#0052CC] text-white hover:bg-[#0747A6]"
              >
                {submitting ? "Creating..." : "Create"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
