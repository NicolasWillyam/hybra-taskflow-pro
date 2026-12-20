"use client";

import React, { useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { getUserInitials, type JiraUserOption } from "./issue-detail.types";

export interface JiraPickerUser extends JiraUserOption {
  username?: string;
}

interface JiraUserPickerProps {
  users: JiraPickerUser[];
  value: string | null;
  onChange: (userId: string | null) => void;
  currentUser?: JiraPickerUser | null;
  allowUnassigned?: boolean;
  unassignedLabel?: string;
  showAssignToMe?: boolean;
  placeholder?: string;
  triggerClassName?: string;
}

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

export function getJiraUserTitle(
  user: JiraPickerUser | null | undefined,
): string {
  if (!user) return "Unknown";
  return (
    user.username?.trim() ||
    user.name?.trim() ||
    user.email?.split("@")[0] ||
    "Unknown"
  );
}

export function JiraUserPicker({
  users,
  value,
  onChange,
  currentUser,
  allowUnassigned = true,
  unassignedLabel = "Unassigned",
  showAssignToMe = false,
  placeholder = "Search people",
  triggerClassName,
}: JiraUserPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selectedUser = useMemo(
    () => users.find((u) => u.id === value) ?? null,
    [users, value],
  );

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      const hay =
        `${u.username ?? ""} ${u.name ?? ""} ${u.email ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [users, query]);

  const selectedTitle = selectedUser
    ? getJiraUserTitle(selectedUser)
    : unassignedLabel;

  const handleSelect = (userId: string | null) => {
    onChange(userId);
    setOpen(false);
    setQuery("");
  };

  return (
    <div className="space-y-1">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-expanded={open}
            className={cn(
              "flex w-full cursor-pointer items-center gap-2.5 rounded-[3px] px-1.5 py-1 text-left transition-colors hover:bg-[#F1F2F4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2684FF]",
              triggerClassName,
            )}
          >
            {selectedUser ? (
              <Avatar className="h-6 w-6 shrink-0">
                {selectedUser.avatarUrl && (
                  <AvatarImage
                    src={selectedUser.avatarUrl}
                    alt={selectedTitle}
                  />
                )}
                <AvatarFallback
                  className={cn(
                    "text-[10px] font-semibold",
                    getAvatarTone(selectedUser.id),
                  )}
                >
                  {getUserInitials(selectedTitle)}
                </AvatarFallback>
              </Avatar>
            ) : (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#6B778C] text-[12px] font-bold text-white">
                ?
              </span>
            )}
            <span className="truncate text-[13px] text-[#172B4D]">
              {selectedTitle}
            </span>
          </button>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          sideOffset={4}
          className="w-[290px] rounded-[3px] border border-[#DFE1E6] bg-white p-0 shadow-[0_4px_8px_-2px_rgba(9,30,66,0.25),0_0_1px_rgba(9,30,66,0.31)]"
        >
          {/* Search box giống Jira */}
          <div className="border-b border-[#EBECF0] p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#5E6C84]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                className="h-8 rounded-[3px] border-[#DFE1E6] pr-2.5 pl-8 text-[12px] text-[#172B4D] focus-visible:border-[#2684FF] focus-visible:ring-0"
              />
            </div>
          </div>

          <div className="max-h-[268px] overflow-y-auto py-1">
            {allowUnassigned && (
              <button
                type="button"
                onClick={() => handleSelect(null)}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between gap-2.5 px-3 py-2 text-left transition-colors hover:bg-[#F4F5F7]",
                  value === null && "bg-[#E9F2FF]/60",
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#6B778C] text-[12px] font-bold text-white">
                    ?
                  </span>
                  <span className="truncate text-[13px] text-[#172B4D]">
                    {unassignedLabel}
                  </span>
                </div>
                {value === null && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#0052CC]" />
                )}
              </button>
            )}

            {filteredUsers.map((user) => {
              const title = getJiraUserTitle(user);
              const isSelected = value === user.id;

              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => handleSelect(user.id)}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between gap-2.5 px-3 py-2 text-left transition-colors hover:bg-[#F4F5F7]",
                    isSelected && "bg-[#E9F2FF]/60",
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar className="h-6 w-6 shrink-0">
                      {user.avatarUrl && (
                        <AvatarImage src={user.avatarUrl} alt={title} />
                      )}
                      <AvatarFallback
                        className={cn(
                          "text-[10px] font-semibold",
                          getAvatarTone(user.id),
                        )}
                      >
                        {getUserInitials(title)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="min-w-0 leading-tight">
                      <p className="truncate text-[13px] font-normal text-[#172B4D]">
                        {title}
                      </p>
                      {user.email && (
                        <p className="truncate text-[11px] text-[#5E6C84]">
                          {user.email}
                        </p>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#0052CC]" />
                  )}
                </button>
              );
            })}

            {filteredUsers.length === 0 && (
              <p className="px-3 py-4 text-center text-[12px] text-[#5E6C84]">
                No matching users
              </p>
            )}
          </div>
        </PopoverContent>
      </Popover>

      {showAssignToMe && currentUser && value !== currentUser.id && (
        <button
          type="button"
          onClick={() => onChange(currentUser.id)}
          className="cursor-pointer px-1.5 text-[12px] font-medium text-[#0052CC] hover:underline"
        >
          Assign to me
        </button>
      )}
    </div>
  );
}
