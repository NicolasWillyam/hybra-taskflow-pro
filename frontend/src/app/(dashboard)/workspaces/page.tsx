"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowRight,
  ArrowUpDown,
  Building2,
  Check,
  Copy,
  FolderKanban,
  Keyboard,
  LayoutGrid,
  List,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { Workspace } from "@/domain/entities/workspace.entity";
import { useWorkspaceContext } from "@/presentation/providers/WorkspaceProvider";
import {
  WorkspaceEmptyState,
  WorkspaceErrorState,
  WorkspaceLoadingState,
} from "@/presentation/components/workspace/WorkspaceFeedback";

type StatusFilter = "ALL" | "ACTIVE" | "ARCHIVED";
type SortMode = "active-first" | "name-asc" | "updated-desc";
type ViewMode = "grid" | "list";

const MONOGRAM_PALETTE = [
  "bg-[#DEEBFF] text-[#0052CC] border-[#B3D4FF]",
  "bg-[#EAE6FF] text-[#403294] border-[#C0B6F2]",
  "bg-[#E3FCEF] text-[#006644] border-[#ABF5D1]",
  "bg-[#FFF0B3] text-[#974F0C] border-[#FFE380]",
  "bg-[#E6FCFF] text-[#006C75] border-[#B3F5FF]",
] as const;

function getMonogramStyle(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % MONOGRAM_PALETTE.length;
  }
  return MONOGRAM_PALETTE[Math.abs(hash) % MONOGRAM_PALETTE.length];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || "WS";
}

function formatDate(value?: string): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function WorkspaceCard({
  workspace,
  isActive,
  viewMode,
  copiedSlug,
  onCopySlug,
}: {
  workspace: Workspace;
  isActive: boolean;
  viewMode: ViewMode;
  copiedSlug: string | null;
  onCopySlug: (slug: string) => void;
}) {
  const isArchived = workspace.status !== "ACTIVE";
  const isCopied = copiedSlug === workspace.slug;

  return (
    <Card
      className={cn(
        "group relative flex overflow-hidden rounded-[4px] border-[#DFE1E6] bg-white shadow-[0_1px_1px_rgba(9,30,66,0.05)] transition-all hover:border-[#2684FF] hover:shadow-sm",
        viewMode === "grid"
          ? "flex-col justify-between"
          : "flex-row items-center justify-between",
        isActive && "border-[#0052CC]/60 ring-1 ring-[#0052CC]/20",
      )}
    >
      {isActive && (
        <span
          aria-hidden="true"
          className="absolute top-0 right-0 left-0 h-[3px] bg-[#0052CC]"
        />
      )}

      <div
        className={cn(
          "flex min-w-0 flex-1 gap-3.5 p-4",
          viewMode === "grid" ? "flex-col" : "items-center",
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/workspaces/${workspace.id}`}
            className="flex min-w-0 items-center gap-3 focus:outline-none"
          >
            <span
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] border text-xs font-bold tracking-tight transition-transform group-hover:scale-[1.03]",
                getMonogramStyle(workspace.slug || workspace.id),
              )}
            >
              {getInitials(workspace.name)}
            </span>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <CardTitle className="truncate text-[14px] font-semibold text-[#172B4D] group-hover:text-[#0052CC]">
                  {workspace.name}
                </CardTitle>
                {isActive && (
                  <Badge className="h-4 rounded-[3px] border-transparent bg-[#DEEBFF] px-1.5 text-[10px] font-bold text-[#0052CC]">
                    Active
                  </Badge>
                )}
              </div>
              <CardDescription className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-[#5E6C84]">
                <span className="truncate">{workspace.slug}</span>
              </CardDescription>
            </div>
          </Link>

          {viewMode === "grid" && (
            <WorkspaceRowMenu
              workspace={workspace}
              isCopied={isCopied}
              onCopySlug={onCopySlug}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            <Badge
              variant="secondary"
              className={cn(
                "h-5 rounded-[3px] px-1.5 text-[10px] font-bold tracking-wide uppercase",
                isArchived
                  ? "bg-[#EBECF0] text-[#5E6C84]"
                  : "bg-[#E3FCEF] text-[#006644]",
              )}
            >
              {isArchived ? (
                <Archive className="mr-1 h-2.5 w-2.5" />
              ) : (
                <Building2 className="mr-1 h-2.5 w-2.5" />
              )}
              {workspace.status === "ACTIVE" ? "Active" : "Archived"}
            </Badge>
            {workspace.updatedAt && (
              <span className="text-[11px] text-[#5E6C84]">
                Updated {formatDate(workspace.updatedAt)}
              </span>
            )}
          </div>

          {viewMode === "grid" && (
            <Link
              href={`/workspaces/${workspace.id}`}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0052CC] hover:underline"
            >
              Open
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>

      {viewMode === "list" && (
        <div className="flex items-center gap-2 pr-3">
          <Link
            href={`/workspaces/${workspace.id}`}
            className="inline-flex h-8 items-center gap-1 rounded-[3px] px-2.5 text-[12px] font-semibold text-[#0052CC] hover:bg-[#DEEBFF]/60"
          >
            Open
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <WorkspaceRowMenu
            workspace={workspace}
            isCopied={isCopied}
            onCopySlug={onCopySlug}
          />
        </div>
      )}
    </Card>
  );
}

function WorkspaceRowMenu({
  workspace,
  isCopied,
  onCopySlug,
}: {
  workspace: Workspace;
  isCopied: boolean;
  onCopySlug: (slug: string) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Actions for ${workspace.name}`}
            className="h-7 w-7 shrink-0 rounded-[3px] text-[#5E6C84] hover:bg-[#EBECF0] hover:text-[#172B4D]"
          />
        }
      >
        <MoreHorizontal className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 rounded-[4px]">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{workspace.name}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            render={
              <Link href={`/workspaces/${workspace.id}`}>
                <Building2 className="mr-2 h-3.5 w-3.5" />
                Open workspace
              </Link>
            }
          />
          <DropdownMenuItem
            render={
              <Link href="/projects">
                <FolderKanban className="mr-2 h-3.5 w-3.5" />
                Browse projects
              </Link>
            }
          />
          <DropdownMenuItem onClick={() => onCopySlug(workspace.slug)}>
            {isCopied ? (
              <Check className="mr-2 h-3.5 w-3.5 text-[#006644]" />
            ) : (
              <Copy className="mr-2 h-3.5 w-3.5" />
            )}
            {isCopied ? "Slug copied" : "Copy slug"}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function WorkspacesPage() {
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);

  const {
    workspaces,
    activeWorkspace,
    isLoading,
    isRefreshing,
    error,
    refreshWorkspaces,
  } = useWorkspaceContext();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [sortMode, setSortMode] = useState<SortMode>("active-first");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (event.key === "/" && !typing) {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (
        event.key === "Escape" &&
        document.activeElement === searchRef.current
      ) {
        setSearch("");
        searchRef.current?.blur();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const stats = useMemo(() => {
    const total = workspaces.length;
    const active = workspaces.filter((w) => w.status === "ACTIVE").length;
    const archived = total - active;
    return { total, active, archived };
  }, [workspaces]);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    const matches = workspaces.filter((workspace) => {
      if (statusFilter !== "ALL" && workspace.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      return `${workspace.name} ${workspace.slug}`
        .toLocaleLowerCase()
        .includes(query);
    });

    return [...matches].sort((a, b) => {
      if (sortMode === "active-first") {
        const aIsActive = a.id === activeWorkspace?.id ? 1 : 0;
        const bIsActive = b.id === activeWorkspace?.id ? 1 : 0;
        if (aIsActive !== bIsActive) return bIsActive - aIsActive;
        const aStatus = a.status === "ACTIVE" ? 1 : 0;
        const bStatus = b.status === "ACTIVE" ? 1 : 0;
        if (aStatus !== bStatus) return bStatus - aStatus;
        return a.name.localeCompare(b.name);
      }
      if (sortMode === "name-asc") {
        return a.name.localeCompare(b.name);
      }
      const aTime = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const bTime = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return bTime - aTime;
    });
  }, [workspaces, search, statusFilter, sortMode, activeWorkspace?.id]);

  const handleCopySlug = (slug: string) => {
    if (!slug || typeof navigator === "undefined") return;
    void navigator.clipboard?.writeText(slug);
    setCopiedSlug(slug);
    window.setTimeout(() => {
      setCopiedSlug((prev) => (prev === slug ? null : prev));
    }, 1800);
  };

  const hasFilters = search.trim().length > 0 || statusFilter !== "ALL";

  return (
    <div className="flex-1 overflow-y-auto bg-[#F4F5F7]">
      <div className="mx-auto flex w-full max-w-6xl flex-col px-5 py-7 sm:px-8">
        {/* Command Header */}
        <Card className="rounded-[4px] border-[#DFE1E6] bg-white shadow-[0_1px_1px_rgba(9,30,66,0.05)]">
          <CardHeader className="p-6 pb-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Badge className="h-5 rounded-[3px] border-transparent bg-[#DEEBFF] px-1.5 text-[10px] font-bold tracking-wider text-[#0052CC] uppercase">
                    <Sparkles className="mr-1 h-3 w-3" />
                    Workspace Hub
                  </Badge>
                  <span className="hidden items-center gap-1 text-[11px] text-[#5E6C84] sm:inline-flex">
                    <Keyboard className="h-3 w-3" />
                    Press{" "}
                    <kbd className="rounded border border-[#DFE1E6] bg-[#F4F5F7] px-1 font-mono text-[10px]">
                      /
                    </kbd>{" "}
                    to search
                  </span>
                </div>

                <h1 className="mt-2 text-[24px] font-semibold tracking-tight text-[#172B4D]">
                  Workspaces
                </h1>
                <p className="mt-0.5 max-w-2xl text-[13px] text-[#5E6C84]">
                  Switch your active workspace context, inspect membership
                  status, or launch a new environment.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void refreshWorkspaces()}
                  disabled={isRefreshing}
                  className="h-8 gap-1.5 rounded-[3px] border-[#DFE1E6] bg-white text-[13px] font-medium text-[#42526E] hover:bg-[#F4F5F7]"
                >
                  <RefreshCw
                    className={cn(
                      "h-3.5 w-3.5",
                      isRefreshing && "animate-spin",
                    )}
                  />
                  Refresh
                </Button>

                <Button
                  size="sm"
                  render={
                    <Link href="/workspaces/create">
                      <Plus className="h-3.5 w-3.5" />
                      Create workspace
                    </Link>
                  }
                  className="h-8 gap-1 rounded-[3px] bg-[#0052CC] text-[13px] font-semibold text-white hover:bg-[#0747A6]"
                />
              </div>
            </div>

            <Separator className="my-4 bg-[#EBECF0]" />

            {/* Telemetry Row */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatTile
                label="Total"
                value={stats.total}
                accent="text-[#172B4D]"
              />
              <StatTile
                label="Active"
                value={stats.active}
                accent="text-[#006644]"
              />
              <StatTile
                label="Archived"
                value={stats.archived}
                accent="text-[#5E6C84]"
              />
              <div className="flex flex-col justify-between rounded-[3px] border border-[#DEEBFF] bg-[#F4F8FF] px-3.5 py-2.5">
                <span className="text-[10px] font-bold tracking-wider text-[#0052CC] uppercase">
                  Current focus
                </span>
                {activeWorkspace ? (
                  <button
                    type="button"
                    onClick={() =>
                      router.push(`/workspaces/${activeWorkspace.id}`)
                    }
                    className="mt-1 flex cursor-pointer items-center justify-between gap-1 text-left text-[13px] font-semibold text-[#172B4D] hover:text-[#0052CC]"
                  >
                    <span className="truncate">{activeWorkspace.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#0052CC]" />
                  </button>
                ) : (
                  <span className="mt-1 text-xs text-[#5E6C84]">
                    None selected
                  </span>
                )}
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Filter & View Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-[#5E6C84]" />
              <Input
                ref={searchRef}
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or slug..."
                className="h-8 rounded-[3px] border-[#DFE1E6] bg-white pr-8 pl-9 text-[13px] text-[#172B4D] focus-visible:border-[#2684FF]"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-[#5E6C84] hover:bg-[#EBECF0]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="inline-flex h-8 items-center rounded-[3px] border border-[#DFE1E6] bg-white p-0.5">
              {(
                [
                  { value: "ALL", label: "All" },
                  { value: "ACTIVE", label: "Active" },
                  { value: "ARCHIVED", label: "Archived" },
                ] as const
              ).map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setStatusFilter(item.value)}
                  className={cn(
                    "h-7 cursor-pointer rounded-[2px] px-2.5 text-[12px] font-medium transition-colors",
                    statusFilter === item.value
                      ? "bg-[#DEEBFF] font-semibold text-[#0052CC]"
                      : "text-[#5E6C84] hover:text-[#172B4D]",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 rounded-[3px] border-[#DFE1E6] bg-white text-[12px] font-medium text-[#42526E]"
                  />
                }
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                {sortMode === "active-first"
                  ? "Active first"
                  : sortMode === "name-asc"
                    ? "Name A–Z"
                    : "Recently updated"}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44 rounded-[4px]">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Sort workspaces</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setSortMode("active-first")}>
                    Active first
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSortMode("name-asc")}>
                    Name A–Z
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSortMode("updated-desc")}>
                    Recently updated
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <div className="inline-flex h-8 items-center rounded-[3px] border border-[#DFE1E6] bg-white p-0.5">
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] transition-colors",
                  viewMode === "grid"
                    ? "bg-[#DEEBFF] text-[#0052CC]"
                    : "text-[#5E6C84] hover:text-[#172B4D]",
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="List view"
                onClick={() => setViewMode("list")}
                className={cn(
                  "flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] transition-colors",
                  viewMode === "list"
                    ? "bg-[#DEEBFF] text-[#0052CC]"
                    : "text-[#5E6C84] hover:text-[#172B4D]",
                )}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* States */}
        {isLoading ? <WorkspaceLoadingState /> : null}

        {!isLoading && error ? (
          <WorkspaceErrorState
            message={error}
            onRetry={() => void refreshWorkspaces()}
            isRetrying={isRefreshing}
          />
        ) : null}

        {!isLoading && !error && workspaces.length === 0 ? (
          <WorkspaceEmptyState />
        ) : null}

        {!isLoading && !error && workspaces.length > 0 ? (
          <div className="mt-4">
            {filtered.length > 0 ? (
              <div
                className={cn(
                  viewMode === "grid"
                    ? "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
                    : "space-y-2.5",
                )}
              >
                {filtered.map((workspace) => (
                  <WorkspaceCard
                    key={workspace.id}
                    workspace={workspace}
                    isActive={workspace.id === activeWorkspace?.id}
                    viewMode={viewMode}
                    copiedSlug={copiedSlug}
                    onCopySlug={handleCopySlug}
                  />
                ))}
              </div>
            ) : (
              <Card className="rounded-[4px] border-dashed border-[#C1C7D0] bg-white shadow-none">
                <CardContent className="flex flex-col items-center justify-center py-10 text-center text-[13px] text-[#5E6C84]">
                  <p>
                    No workspaces match{" "}
                    {search ? (
                      <span className="font-semibold text-[#172B4D]">
                        “{search}”
                      </span>
                    ) : (
                      `filter ${statusFilter}`
                    )}
                    .
                  </p>
                  {hasFilters && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearch("");
                        setStatusFilter("ALL");
                      }}
                      className="mt-3 h-7 rounded-[3px] text-xs"
                    >
                      Clear filters
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <div className="rounded-[3px] border border-[#EBECF0] bg-[#FAFBFC] px-3.5 py-2.5">
      <span className="text-[10px] font-bold tracking-wider text-[#5E6C84] uppercase">
        {label}
      </span>
      <div className={cn("mt-1 text-xl font-bold tabular-nums", accent)}>
        {value}
      </div>
    </div>
  );
}
