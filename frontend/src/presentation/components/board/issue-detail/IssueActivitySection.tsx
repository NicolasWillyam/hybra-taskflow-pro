"use client";

import React from "react";
import { ArrowRight, ArrowUpDown, Clock } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { getJiraUserTitle, type JiraPickerUser } from "./JiraUserPicker";
import {
  getUserInitials,
  type ActivityFilterTab,
  type IssueActivityEntry,
} from "./issue-detail.types";

interface IssueActivitySectionProps {
  currentUser: JiraPickerUser | null;
  activeTab: ActivityFilterTab;
  newestFirst: boolean;
  activities: IssueActivityEntry[];
  commentInput: string;
  commentInputRef: React.RefObject<HTMLInputElement | null>;
  editingCommentId: string | null;
  editingCommentText: string;
  worklogOpen: boolean;
  worklogLogged: string;
  worklogRemaining: string;
  worklogComment: string;
  summaryNote: string | null;
  onSelectTab: (tab: ActivityFilterTab) => void;
  onToggleOrder: () => void;
  onSummarize: () => void;
  onDismissSummary: () => void;
  onCommentInputChange: (val: string) => void;
  onAddComment: (e?: React.FormEvent) => void;
  onStartEditComment: (id: string, currentText: string) => void;
  onChangeEditingComment: (val: string) => void;
  onSaveEditComment: (id: string) => void;
  onCancelEditComment: () => void;
  onDeleteActivity: (id: string) => void;
  onToggleWorklogForm: (open: boolean) => void;
  onChangeWorklogLogged: (val: string) => void;
  onChangeWorklogRemaining: (val: string) => void;
  onChangeWorklogComment: (val: string) => void;
  onSubmitWorklog: (e: React.FormEvent) => void;
  onApprove: () => void;
  onRequestChanges: () => void;
}

const TABS: ActivityFilterTab[] = [
  "All",
  "Comments",
  "History",
  "Work log",
  "Approvals",
];

const AVATAR_PALETTE = [
  "bg-[#0052CC] text-white",
  "bg-[#006644] text-white",
  "bg-[#5243AA] text-white",
  "bg-[#974F0C] text-white",
  "bg-[#0747A6] text-white",
  "bg-[#42526E] text-white",
];

function getAvatarTone(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

export function IssueActivitySection({
  currentUser,
  activeTab,
  newestFirst,
  activities,
  commentInput,
  commentInputRef,
  editingCommentId,
  editingCommentText,
  worklogOpen,
  worklogLogged,
  worklogRemaining,
  worklogComment,
  summaryNote,
  onSelectTab,
  onToggleOrder,
  onSummarize,
  onDismissSummary,
  onCommentInputChange,
  onAddComment,
  onStartEditComment,
  onChangeEditingComment,
  onSaveEditComment,
  onCancelEditComment,
  onDeleteActivity,
  onToggleWorklogForm,
  onChangeWorklogLogged,
  onChangeWorklogRemaining,
  onChangeWorklogComment,
  onSubmitWorklog,
  onApprove,
  onRequestChanges,
}: IssueActivitySectionProps) {
  const currentUserLabel = getJiraUserTitle(currentUser);

  return (
    <div className="mt-7">
      <h3 className="text-[14px] font-semibold text-[#172B4D]">Activity</h3>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[12px] text-[#42526E]">Show:</span>
          {TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => onSelectTab(tab)}
                className={cn(
                  "cursor-pointer rounded-[3px] px-2.5 py-1 text-[12px] font-medium transition-colors",
                  active
                    ? "bg-[#E9F2FF] font-semibold text-[#0052CC]"
                    : "bg-[#F1F2F4] text-[#42526E] hover:bg-[#EBECF0]",
                )}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onSummarize}
            className="h-7 rounded-[3px] bg-[#F1F2F4] px-2.5 text-[12px] font-medium text-[#42526E] hover:bg-[#EBECF0]"
          >
            Summarize
          </Button>
          <button
            type="button"
            onClick={onToggleOrder}
            className="inline-flex cursor-pointer items-center gap-1 rounded-[3px] px-1.5 py-1 text-[12px] font-medium text-[#42526E] hover:bg-[#F1F2F4]"
          >
            <span>{newestFirst ? "Newest first" : "Oldest first"}</span>
            <ArrowUpDown className="h-3.5 w-3.5 text-[#5E6C84]" />
          </button>
        </div>
      </div>

      {summaryNote && (
        <div className="mt-3 flex items-center justify-between rounded-[3px] border border-[#B3D4FF] bg-[#E9F2FF] px-3 py-2 text-xs text-[#0747A6]">
          <span>{summaryNote}</span>
          <button
            type="button"
            onClick={onDismissSummary}
            className="ml-2 cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {activeTab === "Comments" && (
        <form onSubmit={onAddComment} className="mt-4">
          <div className="flex items-start gap-3">
            <Avatar className="mt-0.5 h-8 w-8 shrink-0">
              {currentUser?.avatarUrl && (
                <AvatarImage
                  src={currentUser.avatarUrl}
                  alt={currentUserLabel}
                />
              )}
              <AvatarFallback
                className={cn(
                  "text-xs font-semibold",
                  currentUser?.id
                    ? getAvatarTone(currentUser.id)
                    : "bg-[#6B778C] text-white",
                )}
              >
                {currentUser ? getUserInitials(currentUserLabel) : "?"}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <Input
                ref={commentInputRef}
                value={commentInput}
                onChange={(e) => onCommentInputChange(e.target.value)}
                placeholder="Add a comment..."
                className="h-10 rounded-[3px] border-[#DFE1E6] text-[13px] focus-visible:border-[#2684FF] focus-visible:ring-0"
              />
              <div className="mt-1.5 flex items-center justify-between">
                <p className="text-[11px] text-[#5E6C84]">
                  <strong className="font-semibold text-[#42526E]">
                    Pro tip
                  </strong>
                  : press <strong className="font-bold">M</strong> to comment
                </p>
                {commentInput.trim() && (
                  <Button
                    type="submit"
                    size="sm"
                    className="h-7 rounded-[3px] bg-[#0052CC] px-3 text-xs font-medium text-white hover:bg-[#0747A6]"
                  >
                    Save
                  </Button>
                )}
              </div>
            </div>
          </div>
        </form>
      )}

      {activeTab === "Work log" && (
        <div className="mt-3">
          {!worklogOpen ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onToggleWorklogForm(true)}
              className="h-7 gap-1.5 rounded-[3px] bg-[#F1F2F4] text-xs font-medium text-[#42526E] hover:bg-[#EBECF0]"
            >
              <Clock className="h-3.5 w-3.5" />
              Log work
            </Button>
          ) : (
            <form
              onSubmit={onSubmitWorklog}
              className="space-y-2 rounded-[3px] border border-[#DFE1E6] bg-[#F7F8F9] p-3"
            >
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-medium text-[#5E6C84]">
                    Time spent
                  </label>
                  <Input
                    value={worklogLogged}
                    onChange={(e) => onChangeWorklogLogged(e.target.value)}
                    className="mt-1 h-8 rounded-[3px] bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#5E6C84]">
                    Time remaining
                  </label>
                  <Input
                    value={worklogRemaining}
                    onChange={(e) => onChangeWorklogRemaining(e.target.value)}
                    className="mt-1 h-8 rounded-[3px] bg-white text-xs"
                  />
                </div>
              </div>
              <Input
                value={worklogComment}
                onChange={(e) => onChangeWorklogComment(e.target.value)}
                placeholder="Work description..."
                className="h-8 rounded-[3px] bg-white text-xs"
              />
              <div className="flex items-center gap-2">
                <Button
                  type="submit"
                  size="sm"
                  className="h-7 rounded-[3px] bg-[#0052CC] text-xs text-white hover:bg-[#0747A6]"
                >
                  Save work log
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onToggleWorklogForm(false)}
                  className="h-7 rounded-[3px] text-xs"
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      {activeTab === "Approvals" && (
        <div className="mt-3 flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            onClick={onApprove}
            className="h-7 rounded-[3px] bg-[#006644] text-xs text-white hover:bg-[#005238]"
          >
            Approve
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRequestChanges}
            className="h-7 rounded-[3px] text-xs"
          >
            Request changes
          </Button>
        </div>
      )}

      <div className="mt-5 space-y-4">
        {activities.length === 0 ? (
          <p className="py-3 text-[13px] text-[#5E6C84]">
            No activity yet for {activeTab}.
          </p>
        ) : (
          activities.map((act) => {
            const actorSeed = act.actorId || act.actorName || act.id;
            return (
              <div key={act.id} className="flex items-start gap-3">
                <Avatar className="mt-0.5 h-7 w-7 shrink-0">
                  {act.actorAvatarUrl && (
                    <AvatarImage src={act.actorAvatarUrl} alt={act.actorName} />
                  )}
                  <AvatarFallback
                    className={cn(
                      "text-[10px] font-semibold",
                      getAvatarTone(actorSeed),
                    )}
                  >
                    {getUserInitials(act.actorName)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
                    <span className="font-semibold text-[#172B4D]">
                      {act.actorName}
                    </span>
                    <span className="text-[#42526E]">{act.summary}</span>
                    <span className="text-xs text-[#5E6C84]">
                      {act.timeAgo}
                    </span>
                  </div>

                  {editingCommentId === act.id ? (
                    <div className="mt-1.5 space-y-1.5">
                      <Input
                        value={editingCommentText}
                        onChange={(e) => onChangeEditingComment(e.target.value)}
                        className="h-8 rounded-[3px] text-xs"
                      />
                      <div className="flex gap-1.5">
                        <Button
                          type="button"
                          size="xs"
                          onClick={() => onSaveEditComment(act.id)}
                          className="rounded-[3px] bg-[#0052CC] text-white"
                        >
                          Save
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          onClick={onCancelEditComment}
                          className="rounded-[3px]"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    act.commentText && (
                      <p className="mt-1 rounded-[3px] border border-[#DFE1E6] bg-[#F7F8F9] p-2.5 text-[13px] text-[#172B4D]">
                        {act.commentText}
                      </p>
                    )
                  )}

                  {(act.fromValue || act.toValue) && (
                    <div className="mt-1.5 flex items-center gap-2 text-xs">
                      {act.fromValue && (
                        <span className="rounded-[3px] bg-[#EBECF0] px-1.5 py-0.5 font-semibold text-[#42526E] uppercase">
                          {act.fromValue}
                        </span>
                      )}
                      {act.fromValue && act.toValue && (
                        <ArrowRight className="h-3.5 w-3.5 text-[#5E6C84]" />
                      )}
                      {act.toValue && (
                        <span className="rounded-[3px] bg-[#E9F2FF] px-1.5 py-0.5 font-semibold text-[#0052CC] uppercase">
                          {act.toValue}
                        </span>
                      )}
                    </div>
                  )}

                  {act.canEditDelete && (
                    <div className="mt-1 flex items-center gap-2 text-xs font-medium text-[#5E6C84]">
                      {act.type === "comment" && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              onStartEditComment(act.id, act.commentText ?? "")
                            }
                            className="cursor-pointer hover:text-[#172B4D] hover:underline"
                          >
                            Edit
                          </button>
                          <span>·</span>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteActivity(act.id)}
                        className="cursor-pointer hover:text-[#BF2600] hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
