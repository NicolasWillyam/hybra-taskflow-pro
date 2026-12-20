"use client";

import React from "react";
import {
  Check,
  CheckSquare,
  Copy,
  Eye,
  MoreHorizontal,
  Share2,
  ShieldCheck,
  ThumbsUp,
  X,
  Clock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface IssueDetailHeaderProps {
  issueKey: string;
  watchers: number;
  likes: number;
  watching: boolean;
  liked: boolean;
  copiedLink: boolean;
  syncing: boolean;
  onToggleWatch: () => void;
  onToggleLike: () => void;
  onCopyLink: () => void;
  onOpenWorklog: () => void;
  onApprove: () => void;
  onClose: () => void;
}

export function IssueDetailHeader({
  issueKey,
  watchers,
  likes,
  watching,
  liked,
  copiedLink,
  syncing,
  onToggleWatch,
  onToggleLike,
  onCopyLink,
  onOpenWorklog,
  onApprove,
  onClose,
}: IssueDetailHeaderProps) {
  return (
    <DialogHeader className="flex shrink-0 flex-row items-center justify-between border-b border-[#EBECF0] px-7 py-3.5 text-left">
      <div className="flex items-center gap-2.5">
        <span className="flex h-4 w-4 items-center justify-center rounded-[2px] bg-[#4C9AFF] text-white">
          <CheckSquare className="h-3 w-3" />
        </span>
        <DialogTitle className="text-[13px] font-medium text-[#5E6C84]">
          {issueKey}
        </DialogTitle>
        {syncing && (
          <Badge
            variant="secondary"
            className="rounded-[3px] bg-[#E9F2FF] text-[11px] font-medium text-[#0052CC]"
          >
            Syncing
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-1 text-[#42526E]">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onToggleWatch}
          className={cn(
            "h-8 gap-1.5 rounded-[3px] px-2 text-xs font-semibold",
            watching
              ? "text-[#0052CC] hover:bg-[#E9F2FF]"
              : "text-[#42526E] hover:bg-[#F1F2F4]",
          )}
        >
          <Eye className="h-4 w-4" />
          <span>{watchers}</span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onToggleLike}
          className={cn(
            "h-8 gap-1.5 rounded-[3px] px-2 text-xs font-medium hover:bg-[#F1F2F4]",
            liked && "text-[#0052CC]",
          )}
        >
          <ThumbsUp className="h-3.5 w-3.5" />
          {likes > 0 && <span>{likes}</span>}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onCopyLink}
          className="rounded-[3px] hover:bg-[#F1F2F4]"
          title="Copy issue link"
        >
          {copiedLink ? (
            <Check className="h-4 w-4 text-[#006644]" />
          ) : (
            <Share2 className="h-3.5 w-3.5" />
          )}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="rounded-[3px] hover:bg-[#F1F2F4]"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="rounded-[4px]">
            <DropdownMenuItem onClick={onCopyLink}>
              <Copy className="h-3.5 w-3.5" />
              Copy link
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onOpenWorklog}>
              <Clock className="h-3.5 w-3.5" />
              Log work
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onApprove}>
              <ShieldCheck className="h-3.5 w-3.5 text-[#006644]" />
              Approve issue
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label="Close modal"
          className="rounded-[3px] hover:bg-[#F1F2F4]"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </DialogHeader>
  );
}
