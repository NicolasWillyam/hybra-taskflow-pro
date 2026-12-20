"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Equal,
  Pin,
  Settings,
  X,
  Zap,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  getStatusBadgeClass,
  getUserInitials,
  type DetailFieldKey,
  type IssueDetailData,
  type IssuePriorityOption,
  type JiraUserOption,
  type WorkflowStatusOption,
} from "./issue-detail.types";
import { JiraUserPicker } from "./JiraUserPicker";

interface ApiUserRecord extends JiraUserOption {
  username?: string;
}

interface IssueDetailsSidebarProps {
  draft: IssueDetailData;
  statuses: WorkflowStatusOption[];
  users: ApiUserRecord[];
  currentUser: ApiUserRecord | null;
  pinnedBannerVisible: boolean;
  pinnedFields: DetailFieldKey[];
  hiddenFields: DetailFieldKey[];
  hideEmptyFields: boolean;
  onDismissPinnedBanner: () => void;
  onTogglePinField: (key: DetailFieldKey) => void;
  onToggleHideField: (key: DetailFieldKey) => void;
  onToggleHideEmpty: () => void;
  onShowAllFields: () => void;
  onTransitionStatus: (status: WorkflowStatusOption) => void;
  onChangeAssignee: (userId: string | null) => void;
  onChangePriority: (priority: IssuePriorityOption) => void;
  onAddLabel: (label: string) => void;
  onRemoveLabel: (label: string) => void;
  onChangeDueDate: (date: string | null) => void;
  onToggleIncludeChildren: (checked: boolean) => void;
  onChangeStartDate: (date: string | null) => void;
  onChangeCategory: (category: string | null) => void;
  onChangeTeam: (team: string | null) => void;
  onOpenWorklog: () => void;
  onApprove: () => void;
  onCopyLink: () => void;
}

const PRIORITIES: IssuePriorityOption[] = ["Highest", "High", "Medium", "Low"];
const FIELD_LABELS: Record<DetailFieldKey, string> = {
  assignee: "Assignee",
  reporter: "Reporter",
  priority: "Priority",
  labels: "Labels",
  dueDate: "Due date",
  timeTracking: "Time tracking",
  startDate: "Start date",
  category: "Category",
  team: "Team",
};

function getUserDisplayName(user: ApiUserRecord | null | undefined): string {
  if (!user) return "Unknown";
  return user.name?.trim() || user.username?.trim() || user.email || "Unknown";
}

function PriorityIcon({ priority }: { priority: IssuePriorityOption }) {
  if (priority === "Highest" || priority === "High") {
    return (
      <ArrowUp
        className={cn(
          "h-3.5 w-3.5",
          priority === "Highest" ? "text-[#DE350B]" : "text-[#FF8B00]",
        )}
      />
    );
  }
  if (priority === "Low") {
    return <ArrowDown className="h-3.5 w-3.5 text-[#0065FF]" />;
  }
  return <Equal className="h-3.5 w-3.5 text-[#FF991F]" />;
}

export function IssueDetailsSidebar({
  draft,
  statuses,
  users,
  currentUser,
  pinnedBannerVisible,
  pinnedFields,
  hiddenFields,
  hideEmptyFields,
  onDismissPinnedBanner,
  onTogglePinField,
  onToggleHideField,
  onToggleHideEmpty,
  onShowAllFields,
  onTransitionStatus,
  onChangeAssignee,
  onChangePriority,
  onAddLabel,
  onRemoveLabel,
  onChangeDueDate,
  onToggleIncludeChildren,
  onChangeStartDate,
  onChangeCategory,
  onChangeTeam,
  onOpenWorklog,
  onApprove,
  onCopyLink,
}: IssueDetailsSidebarProps) {
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [labelInput, setLabelInput] = useState("");
  const [categoryInput, setCategoryInput] = useState(draft.category ?? "");
  const [teamInput, setTeamInput] = useState(draft.team ?? "");

  const assigneeUser = users.find((u) => u.id === draft.assigneeId) ?? null;
  const reporterUser = users.find((u) => u.id === draft.reporterId) ?? null;

  const assigneeLabel = assigneeUser
    ? getUserDisplayName(assigneeUser)
    : "Unassigned";
  const reporterLabel = getUserDisplayName(reporterUser);

  const renderField = (key: DetailFieldKey) => {
    switch (key) {
      case "assignee":
        return (
          <JiraUserPicker
            users={users}
            value={draft.assigneeId}
            onChange={onChangeAssignee}
            currentUser={currentUser}
            allowUnassigned
            showAssignToMe
          />
        );
      case "reporter":
        return (
          <JiraUserPicker
            users={users}
            value={draft.reporterId}
            onChange={() => {
              // Nếu API cho đổi reporter thì nối callback tại đây
            }}
            allowUnassigned={false}
          />
        );
      case "priority":
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex cursor-pointer items-center gap-2 rounded-[3px] px-1.5 py-1 hover:bg-[#F1F2F4]"
              >
                <PriorityIcon priority={draft.priority} />
                <span className="text-[13px] text-[#172B4D]">
                  {draft.priority}
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="rounded-[4px]">
              {PRIORITIES.map((p) => (
                <DropdownMenuItem key={p} onClick={() => onChangePriority(p)}>
                  <PriorityIcon priority={p} />
                  <span>{p}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      case "labels":
        return (
          <div className="space-y-1.5 px-1.5">
            <div className="flex flex-wrap gap-1">
              {draft.labels.length > 0 ? (
                draft.labels.map((label) => (
                  <Badge
                    key={label}
                    variant="secondary"
                    className="gap-1 rounded-[3px] bg-[#EBECF0] text-[11px] text-[#172B4D]"
                  >
                    {label}
                    <button
                      type="button"
                      onClick={() => onRemoveLabel(label)}
                      className="hover:text-[#BF2600]"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </Badge>
                ))
              ) : (
                <span className="text-[13px] text-[#5E6C84]">None</span>
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!labelInput.trim()) return;
                onAddLabel(labelInput.trim());
                setLabelInput("");
              }}
              className="flex gap-1.5"
            >
              <Input
                value={labelInput}
                onChange={(e) => setLabelInput(e.target.value)}
                placeholder="Add label..."
                className="h-7 rounded-[3px] text-xs"
              />
              <Button
                type="submit"
                size="xs"
                variant="secondary"
                className="rounded-[3px]"
              >
                Add
              </Button>
            </form>
          </div>
        );
      case "dueDate":
        return (
          <Input
            type="date"
            value={draft.dueDate ?? ""}
            onChange={(e) => onChangeDueDate(e.target.value || null)}
            className="h-7 w-40 rounded-[3px] text-xs"
          />
        );
      case "timeTracking":
        return (
          <div className="space-y-1.5 px-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DFE1E6]">
              <div
                className="h-full bg-[#0052CC] transition-all"
                style={{
                  width: `${Math.min(100, Math.max(0, draft.timeTracking.progressPercent))}%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#5E6C84]">
              <span>{draft.timeTracking.loggedText || "0m logged"}</span>
              <span>{draft.timeTracking.remainingText || "No estimate"}</span>
            </div>
            <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-[12px] text-[#172B4D]">
              <Checkbox
                checked={draft.timeTracking.includeChildIssues}
                onCheckedChange={(checked) =>
                  onToggleIncludeChildren(Boolean(checked))
                }
                className="rounded-[2px]"
              />
              <span>Include child issues</span>
            </label>
          </div>
        );
      case "startDate":
        return (
          <Input
            type="date"
            value={draft.startDate ?? ""}
            onChange={(e) => onChangeStartDate(e.target.value || null)}
            className="h-7 w-40 rounded-[3px] text-xs"
          />
        );
      case "category":
        return (
          <Input
            value={categoryInput}
            onChange={(e) => setCategoryInput(e.target.value)}
            onBlur={() => onChangeCategory(categoryInput.trim() || null)}
            placeholder="None"
            className="h-7 rounded-[3px] text-xs"
          />
        );
      case "team":
        return (
          <Input
            value={teamInput}
            onChange={(e) => setTeamInput(e.target.value)}
            onBlur={() => onChangeTeam(teamInput.trim() || null)}
            placeholder="None"
            className="h-7 rounded-[3px] text-xs"
          />
        );
    }
  };

  const hasFieldValue = (key: DetailFieldKey) => {
    switch (key) {
      case "assignee":
        return Boolean(draft.assigneeId);
      case "reporter":
        return Boolean(draft.reporterId);
      case "priority":
        return Boolean(draft.priority);
      case "labels":
        return draft.labels.length > 0;
      case "dueDate":
        return Boolean(draft.dueDate);
      case "timeTracking":
        return Boolean(
          draft.timeTracking.loggedText || draft.timeTracking.remainingText,
        );
      case "startDate":
        return Boolean(draft.startDate);
      case "category":
        return Boolean(draft.category);
      case "team":
        return Boolean(draft.team);
    }
  };

  return (
    <div className="mt-6 flex min-w-0 flex-col overflow-y-auto pr-1 lg:col-span-5 lg:mt-0">
      <div className="flex flex-wrap items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className={cn(
                "h-8 gap-1.5 rounded-[3px] px-3 text-xs font-bold tracking-wide uppercase",
                getStatusBadgeClass(draft.statusCategory),
              )}
            >
              <span>{draft.statusName}</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="rounded-[4px]">
            {statuses.map((st) => (
              <DropdownMenuItem
                key={st.id}
                onClick={() => onTransitionStatus(st)}
              >
                {st.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 gap-1 rounded-[3px] text-xs font-medium text-[#42526E] hover:bg-[#F1F2F4]"
            >
              <Zap className="h-3.5 w-3.5" />
              Actions
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="rounded-[4px]">
            {currentUser && (
              <DropdownMenuItem
                onClick={() => onChangeAssignee(currentUser.id)}
              >
                Assign to me
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={onOpenWorklog}>
              Log work
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onApprove}>
              Approve issue
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onCopyLink}>Copy link</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {pinnedBannerVisible && (
        <div className="mt-4 rounded-[4px] border border-[#DFE1E6] bg-white px-4 py-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-[#172B4D]">
              Pinned fields
            </span>
            <button
              type="button"
              onClick={onDismissPinnedBanner}
              className="text-[#5E6C84] hover:text-[#172B4D]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {pinnedFields.length === 0 ? (
            <p className="mt-1 flex flex-wrap items-center gap-1 text-[12px] text-[#5E6C84]">
              <span>Click on the</span>
              <Pin className="inline h-3 w-3 rotate-45" />
              <span>next to a field label to start pinning.</span>
            </p>
          ) : (
            <div className="mt-2.5 space-y-2.5">
              {pinnedFields.map((key) => (
                <div
                  key={key}
                  className="grid grid-cols-12 items-start gap-2 text-[13px]"
                >
                  <span className="col-span-5 text-[#5E6C84]">
                    {FIELD_LABELS[key]}
                  </span>
                  <div className="col-span-7">{renderField(key)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-4 rounded-[4px] border border-[#DFE1E6] bg-white">
        <div className="flex items-center justify-between px-4 py-3">
          <button
            type="button"
            onClick={() => setDetailsOpen((v) => !v)}
            className="flex-1 cursor-pointer text-left text-[14px] font-semibold text-[#172B4D]"
          >
            Details
          </button>
          <div className="flex items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="ghost" size="icon-xs">
                  <Settings className="h-3.5 w-3.5 text-[#5E6C84]" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-[4px]">
                <DropdownMenuLabel>Toggle fields</DropdownMenuLabel>
                {(Object.keys(FIELD_LABELS) as DetailFieldKey[]).map((key) => (
                  <DropdownMenuItem
                    key={key}
                    onClick={() => onToggleHideField(key)}
                  >
                    <Checkbox
                      checked={!hiddenFields.includes(key)}
                      className="pointer-events-none rounded-[2px]"
                    />
                    <span>{FIELD_LABELS[key]}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setDetailsOpen((v) => !v)}
            >
              {detailsOpen ? (
                <ChevronUp className="h-4 w-4 text-[#5E6C84]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#5E6C84]" />
              )}
            </Button>
          </div>
        </div>

        {detailsOpen && (
          <div className="space-y-3 border-t border-[#EBECF0] px-4 py-3.5 text-[13px]">
            {(Object.keys(FIELD_LABELS) as DetailFieldKey[])
              .filter((key) => {
                if (hiddenFields.includes(key)) return false;
                if (hideEmptyFields && !hasFieldValue(key)) return false;
                return true;
              })
              .map((key) => {
                const isPinned = pinnedFields.includes(key);
                return (
                  <div
                    key={key}
                    className="group/row grid grid-cols-12 items-start gap-2"
                  >
                    <div className="col-span-5 flex items-center gap-1.5 pt-1 text-[#5E6C84]">
                      <span>{FIELD_LABELS[key]}</span>
                      <button
                        type="button"
                        onClick={() => onTogglePinField(key)}
                        className={cn(
                          "cursor-pointer rounded p-0.5 hover:bg-[#F1F2F4]",
                          isPinned
                            ? "text-[#0052CC] opacity-100"
                            : "opacity-0 group-hover/row:opacity-100",
                        )}
                      >
                        <Pin className="h-3 w-3 rotate-45" />
                      </button>
                    </div>
                    <div className="col-span-7">{renderField(key)}</div>
                  </div>
                );
              })}

            <div className="pt-1">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onToggleHideEmpty}
                className="h-7 rounded-[3px] bg-[#F1F2F4] px-2.5 text-xs font-medium text-[#42526E] hover:bg-[#EBECF0]"
              >
                {hideEmptyFields ? "Show empty fields" : "Hide empty fields"}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-end justify-between px-1 text-[11px] text-[#5E6C84]">
        <div className="space-y-0.5">
          <p>Created {draft.createdAgo}</p>
          <p>Updated {draft.updatedAgo}</p>
        </div>
        <button
          type="button"
          onClick={onShowAllFields}
          className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#42526E] hover:text-[#172B4D]"
        >
          <Settings className="h-3 w-3" />
          Configure
        </button>
      </div>
    </div>
  );
}
