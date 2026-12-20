"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  Search,
  Star,
  Plus,
  LayoutGrid,
  List as ListIcon,
  Kanban,
  ArrowUpDown,
  FolderKanban,
  ListTodo,
  GanttChart,
  MoreHorizontal,
  Settings,
  Copy,
  Link2,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { Project } from "@/domain/entities/project.entity";
import { container } from "@/infrastructure/config/container";
import { safeApiErrorMessage } from "@/infrastructure/http/safe-api-error-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { CreateProjectModal } from "@/presentation/components/projects/CreateProjectModal";

type ViewMode = "table" | "grid";
type FilterScope = "all" | "starred";
type TypeFilter = "ALL" | "SOFTWARE" | "BUSINESS" | "SERVICE_DESK";

const STARRED_STORAGE_KEY = "hybra_starred_projects_v1";

const PROJECT_ACCENTS = [
  "bg-indigo-100 text-indigo-600",
  "bg-[#E9F2FF] text-[#0052CC]",
  "bg-purple-100 text-purple-600",
  "bg-emerald-100 text-emerald-600",
  "bg-amber-100 text-amber-700",
];

function suggestProjectKey(name: string): string {
  const letters = name
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (letters.length === 0) return "";
  if (letters.length === 1) return letters[0].slice(0, 4);
  return letters
    .map((part) => part[0])
    .join("")
    .slice(0, 5);
}

function getProjectHref(project: Project, subPath: string): string {
  if (project.url && subPath === "") return project.url;
  return `/projects/${project.id}${subPath ? `/${subPath}` : ""}`;
}

function ProjectQuickViews({ project }: { project: Project }) {
  return (
    <div className="inline-flex items-center justify-end gap-0.5">
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        render={<Link href={getProjectHref(project, "board")} />}
        title="Board"
        aria-label={`Open ${project.name} board`}
      >
        <Kanban className="h-3.5 w-3.5 text-slate-600" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        render={<Link href={getProjectHref(project, "issues")} />}
        title="List / Issues"
        aria-label={`Open ${project.name} issues`}
      >
        <ListTodo className="h-3.5 w-3.5 text-slate-600" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        render={<Link href={getProjectHref(project, "timeline")} />}
        title="Timeline"
        aria-label={`Open ${project.name} timeline`}
      >
        <GanttChart className="h-3.5 w-3.5 text-slate-600" />
      </Button>
    </div>
  );
}

function ProjectRowActions({
  project,
  isStarred,
  canDelete,
  onToggleStar,
  onCopyKey,
  onCopyLink,
  onRequestDelete,
}: {
  project: Project;
  isStarred: boolean;
  canDelete: boolean;
  onToggleStar: () => void;
  onCopyKey: () => void;
  onCopyLink: () => void;
  onRequestDelete: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={`Actions for ${project.name}`}
          />
        }
      >
        <MoreHorizontal className="h-4 w-4 text-slate-600" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 rounded-[4px]">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-[11px] text-slate-500">
            {project.key}
          </DropdownMenuLabel>
          <DropdownMenuItem
            render={<Link href={getProjectHref(project, "board")} />}
          >
            <Kanban className="mr-2 h-3.5 w-3.5" />
            Open board
          </DropdownMenuItem>
          <DropdownMenuItem
            render={<Link href={getProjectHref(project, "issues")} />}
          >
            <ListTodo className="mr-2 h-3.5 w-3.5" />
            Issues & backlog
          </DropdownMenuItem>
          <DropdownMenuItem
            render={<Link href={getProjectHref(project, "timeline")} />}
          >
            <GanttChart className="mr-2 h-3.5 w-3.5" />
            Timeline
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={onToggleStar}>
            <Star
              className={cn(
                "mr-2 h-3.5 w-3.5",
                isStarred && "fill-[#FFAB00] text-[#FFAB00]",
              )}
            />
            {isStarred ? "Remove from starred" : "Add to starred"}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onCopyKey}>
            <Copy className="mr-2 h-3.5 w-3.5" />
            Copy project key
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onCopyLink}>
            <Link2 className="mr-2 h-3.5 w-3.5" />
            Copy project link
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            render={<Link href={getProjectHref(project, "settings")} />}
          >
            <Settings className="mr-2 h-3.5 w-3.5" />
            Project settings
          </DropdownMenuItem>
          {canDelete && (
            <DropdownMenuItem variant="destructive" onClick={onRequestDelete}>
              <Trash2 className="mr-2 h-3.5 w-3.5" />
              Delete project
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function ProjectsPage() {
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);
  const [loadedPageKey, setLoadedPageKey] = useState("");
  const [failedPageKey, setFailedPageKey] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [totalProjects, setTotalProjects] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterScope, setFilterScope] = useState<FilterScope>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [sortAsc, setSortAsc] = useState(true);
  const [starredIds, setStarredIds] = useState<Record<string, boolean>>({});

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  const canDeleteProject = useMemo(() => {
    const useCases = container.useCases as Record<string, unknown>;
    return Boolean(
      useCases.deleteProject &&
      typeof (useCases.deleteProject as { execute?: unknown }).execute ===
        "function",
    );
  }, []);

  // Load persisted starred state once
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STARRED_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, boolean>;
      if (parsed && typeof parsed === "object") {
        setStarredIds(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Keyboard shortcuts: '/' focuses search, 'Escape' clears search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (e.key === "/" && !isTyping && !isCreateOpen && !projectToDelete) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape" && searchQuery && !isCreateOpen) {
        setPageIndex(0);
        setSearchQuery("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isCreateOpen, projectToDelete, searchQuery]);

  const searchTerm = searchQuery.trim();
  const pageKey = `${searchTerm}:${pageIndex}`;
  const pageSize = 20;

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      void container.useCases.getProjects
        .execute({
          offset: pageIndex * pageSize,
          limit: pageSize,
          search: searchTerm,
        })
        .then((page) => {
          if (!active) return;
          setProjects(page.items);
          setTotalProjects(page.total);
          setLoadedPageKey(pageKey);
          setFailedPageKey("");
          setLoadError(null);
        })
        .catch((error: unknown) => {
          if (!active) return;
          setFailedPageKey(pageKey);
          setLoadError(
            safeApiErrorMessage(error, "Projects could not be loaded."),
          );
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [pageIndex, pageKey, retryKey, searchTerm]);

  const openCreateModal = useCallback(() => {
    setIsCreateOpen(true);
  }, []);

  const toggleStar = useCallback((id: string, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    setStarredIds((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem(STARRED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const handleCopyKey = useCallback(
    (project: Project) => {
      void navigator.clipboard?.writeText(project.key);
      showToast(`Copied key "${project.key}".`);
    },
    [showToast],
  );

  const handleCopyLink = useCallback(
    (project: Project) => {
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const fullUrl = `${origin}${getProjectHref(project, "board")}`;
      void navigator.clipboard?.writeText(fullUrl);
      showToast(`Copied link for "${project.name}".`);
    },
    [showToast],
  );

  const handleConfirmDelete = async () => {
    if (!projectToDelete || !canDeleteProject) return;
    setDeleting(true);
    try {
      const deleteUseCase = (
        container.useCases as {
          deleteProject: { execute: (id: string) => Promise<void> };
        }
      ).deleteProject;
      await deleteUseCase.execute(projectToDelete.id);
      showToast(`Deleted project "${projectToDelete.name}".`);
      setProjectToDelete(null);
      setLoadedPageKey("");
      setRetryKey((k) => k + 1);
    } catch (error: unknown) {
      showToast(safeApiErrorMessage(error, "Could not delete project."));
    } finally {
      setDeleting(false);
    }
  };

  const filteredProjects = useMemo(() => {
    return projects
      .filter((p) => {
        if (filterScope === "starred" && !starredIds[p.id]) return false;
        if (
          typeFilter !== "ALL" &&
          (p.projectTypeKey ?? "").toUpperCase() !== typeFilter
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const starDiff =
          Number(Boolean(starredIds[b.id])) - Number(Boolean(starredIds[a.id]));
        if (starDiff !== 0) return starDiff;
        const cmp = a.name.localeCompare(b.name);
        return sortAsc ? cmp : -cmp;
      });
  }, [projects, filterScope, typeFilter, starredIds, sortAsc]);

  const loading = loadedPageKey !== pageKey && failedPageKey !== pageKey;

  const starredCount = useMemo(
    () => projects.filter((p) => starredIds[p.id]).length,
    [projects, starredIds],
  );

  const hasActiveFilters =
    Boolean(searchQuery) || filterScope === "starred" || typeFilter !== "ALL";

  return (
    <div className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col px-6 py-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            All projects
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Projects you are a member of across your account.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => {
              setLoadedPageKey("");
              setRetryKey((k) => k + 1);
            }}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", loading && "animate-spin")}
            />
            Refresh
          </Button>
          <Button
            type="button"
            size="lg"
            onClick={openCreateModal}
            className="gap-1.5"
          >
            <Plus className="h-4 w-4" />
            Create New Project
          </Button>
        </div>
      </div>

      {toastMessage && (
        <div
          role="status"
          className="mt-4 flex items-center justify-between rounded-[3px] border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900"
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="cursor-pointer rounded p-0.5 text-emerald-700 hover:bg-emerald-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Search, Filter, ViewMode */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input
              ref={searchInputRef}
              value={searchQuery}
              onChange={(e) => {
                setPageIndex(0);
                setSearchQuery(e.target.value);
              }}
              placeholder="Search projects (/)"
              className="h-8 pr-7 pl-8 text-[13px]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setPageIndex(0);
                  setSearchQuery("");
                }}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 rounded-[3px] bg-[#F4F5F7] p-0.5">
            <button
              type="button"
              onClick={() => setFilterScope("all")}
              className={cn(
                "cursor-pointer rounded-[3px] px-2.5 py-1 text-xs font-medium transition-colors",
                filterScope === "all"
                  ? "bg-white font-semibold text-[#0052CC] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900",
              )}
            >
              All ({totalProjects})
            </button>
            <button
              type="button"
              onClick={() => setFilterScope("starred")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 rounded-[3px] px-2.5 py-1 text-xs font-medium transition-colors",
                filterScope === "starred"
                  ? "bg-white font-semibold text-[#0052CC] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900",
              )}
            >
              <Star className="h-3 w-3 fill-[#FFAB00] text-[#FFAB00]" />
              Starred ({starredCount})
            </button>
          </div>

          <Select
            value={typeFilter}
            onValueChange={(val) => setTypeFilter(val as TypeFilter)}
          >
            <SelectTrigger size="sm" className="w-40 bg-white text-xs">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All types</SelectItem>
              <SelectItem value="SOFTWARE">Software</SelectItem>
              <SelectItem value="BUSINESS">Business</SelectItem>
              <SelectItem value="SERVICE_DESK">Service Desk</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-1 rounded-[3px] border border-slate-300 bg-white p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("table")}
            aria-label="Table view"
            className={cn(
              "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[3px] px-2.5 text-xs font-medium transition-colors",
              viewMode === "table"
                ? "bg-[#E9F2FF] font-semibold text-[#0052CC]"
                : "text-slate-600 hover:bg-[#F4F5F7]",
            )}
          >
            <ListIcon className="h-3.5 w-3.5" />
            <span>List</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
            className={cn(
              "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[3px] px-2.5 text-xs font-medium transition-colors",
              viewMode === "grid"
                ? "bg-[#E9F2FF] font-semibold text-[#0052CC]"
                : "text-slate-600 hover:bg-[#F4F5F7]",
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Cards</span>
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="mt-5 space-y-2.5">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-14 animate-pulse rounded-[3px] border border-slate-200 bg-slate-100/70"
            />
          ))}
        </div>
      ) : failedPageKey === pageKey ? (
        <div
          role="alert"
          className="mt-5 rounded-[3px] border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <p>{loadError ?? "Projects could not be loaded."}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => {
              setFailedPageKey("");
              setLoadError(null);
              setRetryKey((key) => key + 1);
            }}
          >
            Retry
          </Button>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-[4px] border border-dashed border-slate-300 bg-[#FAFBFC] py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#E9F2FF] text-[#0052CC]">
            <FolderKanban className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            {hasActiveFilters
              ? "No projects match your filter"
              : "No projects yet"}
          </h2>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            {hasActiveFilters
              ? "Try clearing your search keyword or switching back to all projects."
              : "Create your first project to get started."}
          </p>
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setPageIndex(0);
                setSearchQuery("");
                setFilterScope("all");
                setTypeFilter("ALL");
              }}
              className="mt-4"
            >
              Reset filters
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={openCreateModal}
              className="mt-4"
            >
              Create New Project
            </Button>
          )}
        </div>
      ) : viewMode === "table" ? (
        <div className="mt-4 overflow-hidden rounded-[3px] border border-slate-200 bg-white shadow-2xs">
          <Table className="min-w-[780px] text-[13px]">
            <TableHeader className="bg-[#FAFBFC]">
              <TableRow className="hover:bg-[#FAFBFC]">
                <TableHead className="w-10 px-3 text-center">
                  <Star className="mx-auto h-3.5 w-3.5 text-slate-400" />
                </TableHead>
                <TableHead className="px-3">
                  <button
                    type="button"
                    onClick={() => setSortAsc((prev) => !prev)}
                    className="inline-flex cursor-pointer items-center gap-1 font-semibold text-slate-600 hover:text-slate-900"
                  >
                    <span>Name</span>
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </TableHead>
                <TableHead className="w-28 px-3">Key</TableHead>
                <TableHead className="w-44 px-3">Type</TableHead>
                <TableHead className="w-44 px-3">Lead</TableHead>
                <TableHead className="w-36 px-3 text-right">
                  Quick views
                </TableHead>
                <TableHead className="w-12 px-3 text-right" />
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredProjects.map((p, idx) => {
                const isStarred = Boolean(starredIds[p.id]);
                const accentClass =
                  PROJECT_ACCENTS[idx % PROJECT_ACCENTS.length];

                return (
                  <TableRow
                    key={p.id}
                    className="group transition-colors hover:bg-[#F4F5F7]/70"
                  >
                    <TableCell className="px-3 py-3 text-center">
                      <button
                        type="button"
                        onClick={(e) => toggleStar(p.id, e)}
                        aria-label={
                          isStarred ? "Unstar project" : "Star project"
                        }
                        className="cursor-pointer rounded-[3px] p-1 text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-[#FFAB00]"
                      >
                        <Star
                          className={cn(
                            "h-4 w-4",
                            isStarred && "fill-[#FFAB00] text-[#FFAB00]",
                          )}
                        />
                      </button>
                    </TableCell>

                    <TableCell className="px-3 py-3">
                      <Link
                        href={getProjectHref(p, "board")}
                        className="flex items-center gap-3"
                      >
                        {p.avatarUrl ? (
                          <Avatar className="h-7 w-7 rounded-[3px]">
                            <AvatarImage src={p.avatarUrl} alt={p.name} />
                            <AvatarFallback
                              className={cn("rounded-[3px]", accentClass)}
                            >
                              <Kanban className="h-4 w-4" />
                            </AvatarFallback>
                          </Avatar>
                        ) : (
                          <span
                            className={cn(
                              "flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px]",
                              accentClass,
                            )}
                          >
                            <Kanban className="h-4 w-4" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900 group-hover:text-[#0052CC]">
                            {p.name}
                          </p>
                          {p.description && (
                            <p className="line-clamp-1 text-xs text-slate-500">
                              {p.description}
                            </p>
                          )}
                        </div>
                      </Link>
                    </TableCell>

                    <TableCell className="px-3 py-3">
                      <Badge
                        variant="secondary"
                        className="rounded-[3px] bg-[#EBECF0] px-2 py-0.5 text-[11px] font-bold tracking-wide text-slate-700 uppercase"
                      >
                        {p.key}
                      </Badge>
                    </TableCell>

                    <TableCell className="px-3 py-3 text-xs text-slate-600">
                      {p.projectTypeKey ?? "Type unavailable"}
                    </TableCell>

                    <TableCell className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar className="h-6 w-6">
                          <AvatarFallback className="bg-[#172B4D] text-[10px] font-semibold text-white">
                            {p.leadId ? "ID" : "—"}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-[13px] text-slate-800">
                          {p.leadId ? "Assigned lead" : "No lead assigned"}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="px-3 py-3 text-right">
                      <ProjectQuickViews project={p} />
                    </TableCell>

                    <TableCell className="px-3 py-3 text-right">
                      <ProjectRowActions
                        project={p}
                        isStarred={isStarred}
                        canDelete={canDeleteProject}
                        onToggleStar={() => toggleStar(p.id)}
                        onCopyKey={() => handleCopyKey(p)}
                        onCopyLink={() => handleCopyLink(p)}
                        onRequestDelete={() => setProjectToDelete(p)}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((p, idx) => {
            const isStarred = Boolean(starredIds[p.id]);
            const accentClass = PROJECT_ACCENTS[idx % PROJECT_ACCENTS.length];

            return (
              <div
                key={p.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-[4px] border border-slate-200 bg-white shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
              >
                <div className="h-1.5 w-full bg-gradient-to-r from-[#0052CC] to-[#2684FF]" />

                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={getProjectHref(p, "board")}
                      className="flex min-w-0 items-center gap-2.5"
                    >
                      {p.avatarUrl ? (
                        <Avatar className="h-9 w-9 rounded-[3px]">
                          <AvatarImage src={p.avatarUrl} alt={p.name} />
                          <AvatarFallback
                            className={cn("rounded-[3px]", accentClass)}
                          >
                            <Kanban className="h-5 w-5" />
                          </AvatarFallback>
                        </Avatar>
                      ) : (
                        <span
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px]",
                            accentClass,
                          )}
                        >
                          <Kanban className="h-5 w-5" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <h2 className="truncate text-[15px] font-semibold text-slate-900 group-hover:text-[#0052CC]">
                          {p.name}
                        </h2>
                        <p className="text-[11px] font-medium text-slate-500">
                          {p.key} · {p.projectTypeKey ?? "Type unavailable"}
                        </p>
                      </div>
                    </Link>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={(e) => toggleStar(p.id, e)}
                        aria-label={
                          isStarred ? "Unstar project" : "Star project"
                        }
                        className="cursor-pointer rounded-[3px] p-1 text-slate-400 transition-colors hover:bg-[#F4F5F7] hover:text-[#FFAB00]"
                      >
                        <Star
                          className={cn(
                            "h-4 w-4",
                            isStarred && "fill-[#FFAB00] text-[#FFAB00]",
                          )}
                        />
                      </button>
                      <ProjectRowActions
                        project={p}
                        isStarred={isStarred}
                        canDelete={canDeleteProject}
                        onToggleStar={() => toggleStar(p.id)}
                        onCopyKey={() => handleCopyKey(p)}
                        onCopyLink={() => handleCopyLink(p)}
                        onRequestDelete={() => setProjectToDelete(p)}
                      />
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 min-h-[36px] text-xs leading-relaxed text-slate-600">
                    {p.description || "No description provided."}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-1.5">
                      <Avatar className="h-5 w-5">
                        <AvatarFallback className="bg-[#172B4D] text-[9px] font-semibold text-white">
                          {p.leadId ? "ID" : "—"}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-[11px] text-slate-500">
                        {p.leadId ? "Assigned lead" : "No lead assigned"}
                      </span>
                    </div>

                    <ProjectQuickViews project={p} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && failedPageKey !== pageKey && totalProjects > pageSize ? (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
          <span>
            Showing {pageIndex * pageSize + 1}–
            {Math.min((pageIndex + 1) * pageSize, totalProjects)} of{" "}
            {totalProjects}
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pageIndex === 0}
              onClick={() => setPageIndex((page) => Math.max(0, page - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={(pageIndex + 1) * pageSize >= totalProjects}
              onClick={() => setPageIndex((page) => page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      {/* Create modal */}
      <CreateProjectModal
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        suggestKey={suggestProjectKey}
        onCreated={(createdName) => {
          showToast(`Created project "${createdName}".`);
          setPageIndex(0);
          setLoadedPageKey("");
          setRetryKey((k) => k + 1);
        }}
      />

      {/* Delete confirmation dialog */}
      {projectToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-project-title"
        >
          <div className="w-full max-w-md rounded-[4px] border border-slate-200 bg-white p-5 shadow-xl">
            <h2
              id="delete-project-title"
              className="text-base font-semibold text-slate-900"
            >
              Delete project?
            </h2>
            <p className="mt-2 text-[13px] text-slate-600">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-900">
                {projectToDelete.name}
              </span>{" "}
              (<span className="font-mono">{projectToDelete.key}</span>)? This
              action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={deleting}
                onClick={() => setProjectToDelete(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? "Deleting..." : "Delete"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
