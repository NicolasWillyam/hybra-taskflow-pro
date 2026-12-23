"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckSquare,
  ChevronDown,
  Clock,
  Filter,
  FolderKanban,
  History,
  Keyboard,
  Layers,
  LayoutGrid,
  List,
  RefreshCw,
  Search,
  Sparkles,
  Star,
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { container } from "@/infrastructure/config/container";
import { ApiError } from "@/infrastructure/http/http-client";
import { useAuth } from "@/presentation/hooks/useAuth";

interface ProjectItem {
  id: string;
  key: string;
  name: string;
  projectTypeKey?: string;
}

interface IssueItem {
  id: string;
  issueKey?: string;
  key?: string;
  summary: string;
  statusCategory?: string | null;
  statusName?: string | null;
  updatedAt?: string;
}

interface WorkItem {
  id: string;
  projectId: string;
  projectKey: string;
  projectName: string;
  issueKey: string;
  summary: string;
  statusCategory: string;
  statusName: string;
  updatedAt?: string;
}

type WorkTab = "assigned" | "worked-on" | "viewed" | "starred";
type QueueLayout = "grouped" | "flat";

const STORAGE_KEYS = {
  starred: "hybra_works_starred_ids_v1",
  viewed: "hybra_works_viewed_items_v1",
} as const;

const PROJECT_ACCENTS = [
  "bg-[#E9F2FF] text-[#0052CC]",
  "bg-indigo-100 text-indigo-600",
  "bg-purple-100 text-purple-600",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
] as const;

const STATUS_GROUPS: ReadonlyArray<{
  key: string;
  label: string;
  dotClass: string;
  badgeClass: string;
}> = [
  {
    key: "IN_PROGRESS",
    label: "In Progress",
    dotClass: "bg-[#0052CC]",
    badgeClass: "bg-[#E9F2FF] text-[#0052CC]",
  },
  {
    key: "TO_DO",
    label: "To Do",
    dotClass: "bg-slate-500",
    badgeClass: "bg-slate-100 text-slate-700",
  },
  {
    key: "OTHER",
    label: "Other Statuses",
    dotClass: "bg-purple-600",
    badgeClass: "bg-purple-100 text-purple-700",
  },
];

function getProjectAccent(key: string): string {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % PROJECT_ACCENTS.length;
  }
  return PROJECT_ACCENTS[Math.abs(hash) % PROJECT_ACCENTS.length];
}

function normalizeCategory(value?: string | null): string {
  if (!value) return "TO_DO";
  return value
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
}

function getStatusGroupKey(
  category: string,
): "IN_PROGRESS" | "TO_DO" | "OTHER" {
  if (category === "IN_PROGRESS" || category === "ACTIVE") return "IN_PROGRESS";
  if (category === "TO_DO" || category === "TODO" || category === "BACKLOG") {
    return "TO_DO";
  }
  return "OTHER";
}

function getStatusLozengeClass(category: string): string {
  if (category === "DONE" || category === "CLOSED") {
    return "border-transparent bg-emerald-100 text-emerald-800";
  }
  if (category === "IN_PROGRESS" || category === "ACTIVE") {
    return "border-transparent bg-[#E9F2FF] text-[#0052CC]";
  }
  return "border-transparent bg-slate-100 text-slate-700";
}

function readStarredIds(userId: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(
      `${STORAGE_KEYS.starred}:${userId}`,
    );
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function writeStarredIds(userId: string, ids: Set<string>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${STORAGE_KEYS.starred}:${userId}`,
      JSON.stringify(Array.from(ids)),
    );
  } catch {
    // ignore storage quota errors
  }
}

function readViewedItems(userId: string): WorkItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${STORAGE_KEYS.viewed}:${userId}`);
    const parsed = raw ? (JSON.parse(raw) as WorkItem[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function pushViewedItem(userId: string, item: WorkItem): WorkItem[] {
  const current = readViewedItems(userId).filter((i) => i.id !== item.id);
  const next = [item, ...current].slice(0, 25);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        `${STORAGE_KEYS.viewed}:${userId}`,
        JSON.stringify(next),
      );
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

async function listAssignedIssues(
  projectId: string,
  userId: string,
): Promise<IssueItem[]> {
  const items: IssueItem[] = [];
  let offset = 0;
  let total = Number.POSITIVE_INFINITY;

  while (offset < total) {
    const page = await container.httpClient.get<{
      items?: IssueItem[];
      total?: number;
    }>(`/projects/${encodeURIComponent(projectId)}/issues`, {
      params: {
        offset,
        limit: 100,
        assigneeId: userId,
        sort: "updatedAt",
        direction: "DESC",
      },
    });

    const pageItems = page.items ?? [];
    items.push(...pageItems);
    total = typeof page.total === "number" ? page.total : pageItems.length;
    if (pageItems.length === 0) break;
    offset += pageItems.length;
  }

  return items;
}

export default function WorksPage() {
  const { user, isAuthenticated } = useAuth();
  const userId = user?.id;

  const requestSeqRef = useRef(0);
  const searchRef = useRef<HTMLInputElement>(null);

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [assignedIssues, setAssignedIssues] = useState<WorkItem[]>([]);
  const [starredIds, setStarredIds] = useState<Set<string>>(new Set());
  const [viewedItems, setViewedItems] = useState<WorkItem[]>([]);

  const [activeTab, setActiveTab] = useState<WorkTab>("assigned");
  const [queueLayout, setQueueLayout] = useState<QueueLayout>("grouped");
  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState<string>("ALL");

  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [partialWarning, setPartialWarning] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    setStarredIds(readStarredIds(userId));
    setViewedItems(readViewedItems(userId));
  }, [userId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (
        e.key === "Escape" &&
        document.activeElement === searchRef.current
      ) {
        setQuery("");
        searchRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const loadWork = useCallback(async () => {
    if (!userId) return;
    const seq = ++requestSeqRef.current;

    setIsLoading(true);
    setError(null);
    setPartialWarning(null);

    try {
      const projectItems: ProjectItem[] = [];
      let offset = 0;
      let total = Number.POSITIVE_INFINITY;

      while (offset < total) {
        const page = await container.useCases.getProjects.execute({
          offset,
          limit: 100,
        });
        const pageItems = ((page.items ?? []) as ProjectItem[]).filter((p) =>
          Boolean(p?.id && p?.name),
        );
        projectItems.push(...pageItems);
        total = typeof page.total === "number" ? page.total : pageItems.length;
        if (pageItems.length === 0) break;
        offset += pageItems.length;
      }

      if (seq !== requestSeqRef.current) return;

      let forbiddenCount = 0;
      const issueGroups = await Promise.all(
        projectItems.map(async (project) => {
          try {
            const items = await listAssignedIssues(project.id, userId);
            return items
              .filter((issue) => Boolean(issue?.id && issue?.summary))
              .map<WorkItem>((issue) => {
                const category = normalizeCategory(issue.statusCategory);
                return {
                  id: issue.id,
                  projectId: project.id,
                  projectKey: project.key,
                  projectName: project.name,
                  issueKey: issue.issueKey ?? issue.key ?? project.key,
                  summary: issue.summary,
                  statusCategory: category,
                  statusName: issue.statusName?.trim() || "To Do",
                  updatedAt: issue.updatedAt,
                };
              })
              .filter((issue) => issue.statusCategory !== "DONE");
          } catch (err) {
            if (err instanceof ApiError && err.status === 403) {
              forbiddenCount += 1;
            }
            return [];
          }
        }),
      );

      if (seq !== requestSeqRef.current) return;

      setProjects(projectItems);
      setAssignedIssues(issueGroups.flat());
      setHasLoadedOnce(true);

      if (forbiddenCount > 0) {
        setPartialWarning(
          `Skipped ${forbiddenCount} project(s) due to restricted workspace permissions.`,
        );
      }
    } catch (cause) {
      if (seq !== requestSeqRef.current) return;
      if (cause instanceof ApiError && cause.status === 403) {
        setError(
          "You do not have access to some project data. Refresh your workspace access and try again.",
        );
      } else {
        setError(
          "Your work could not be loaded. Check your connection and retry.",
        );
      }
      setHasLoadedOnce(true);
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [userId]);

  useEffect(() => {
    if (!isAuthenticated || !userId) return;
    void loadWork();
  }, [isAuthenticated, userId, loadWork]);

  const toggleStar = (issueId: string) => {
    if (!userId) return;
    setStarredIds((prev) => {
      const next = new Set(prev);
      if (next.has(issueId)) next.delete(issueId);
      else next.add(issueId);
      writeStarredIds(userId, next);
      return next;
    });
  };

  const recordViewed = (item: WorkItem) => {
    if (!userId) return;
    setViewedItems(pushViewedItem(userId, item));
  };

  const metrics = useMemo(() => {
    const inProgress = assignedIssues.filter(
      (i) => getStatusGroupKey(i.statusCategory) === "IN_PROGRESS",
    ).length;
    const todo = assignedIssues.filter(
      (i) => getStatusGroupKey(i.statusCategory) === "TO_DO",
    ).length;
    const activeProjects = new Set(assignedIssues.map((i) => i.projectId)).size;
    return {
      totalOpen: assignedIssues.length,
      inProgress,
      todo,
      activeProjects,
      workloadRatio:
        assignedIssues.length > 0
          ? Math.round((inProgress / assignedIssues.length) * 100)
          : 0,
    };
  }, [assignedIssues]);

  const selectedProjectName = useMemo(() => {
    if (projectFilter === "ALL") return "All projects";
    return (
      projects.find((p) => p.id === projectFilter)?.name ?? "Filtered project"
    );
  }, [projectFilter, projects]);

  const filterList = useCallback(
    (list: WorkItem[]) => {
      const q = query.trim().toLowerCase();
      return list.filter((item) => {
        if (projectFilter !== "ALL" && item.projectId !== projectFilter) {
          return false;
        }
        if (!q) return true;
        return (
          item.summary.toLowerCase().includes(q) ||
          item.issueKey.toLowerCase().includes(q) ||
          item.projectName.toLowerCase().includes(q)
        );
      });
    },
    [query, projectFilter],
  );

  const visibleAssigned = useMemo(
    () => filterList(assignedIssues),
    [assignedIssues, filterList],
  );

  const starredIssues = useMemo(
    () => filterList(assignedIssues.filter((i) => starredIds.has(i.id))),
    [assignedIssues, starredIds, filterList],
  );

  const visibleViewed = useMemo(
    () => filterList(viewedItems),
    [viewedItems, filterList],
  );

  const isDataReady = hasLoadedOnce && isAuthenticated && Boolean(userId);
  const hasActiveFilter = query.trim().length > 0 || projectFilter !== "ALL";

  const tabs: { value: WorkTab; label: string; count?: number }[] = [
    {
      value: "assigned",
      label: "Assigned to me",
      count: isDataReady ? assignedIssues.length : undefined,
    },
    { value: "worked-on", label: "Worked on" },
    {
      value: "viewed",
      label: "Viewed",
      count: viewedItems.length || undefined,
    },
    { value: "starred", label: "Starred", count: starredIds.size || undefined },
  ];

  return (
    <div className="min-h-full w-full overflow-y-auto bg-white">
      <div className="mx-auto max-w-[1320px] px-6 py-6">
        {/* Command Header + Telemetry Strip */}
        <div className="relative overflow-hidden rounded-[6px] border border-slate-200 bg-white shadow-2xs">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#0052CC] via-[#0c66e4] to-[#2684FF]" />

          <div className="px-6 py-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-5 items-center gap-1 rounded-[3px] bg-[#E9F2FF] px-2 text-[10px] font-bold tracking-wider text-[#0052CC] uppercase">
                    <Sparkles className="h-3 w-3" />
                    Work Queue
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <Keyboard className="h-3 w-3" />
                    Press{" "}
                    <kbd className="rounded-[3px] border border-slate-200 bg-slate-50 px-1 font-mono text-[10px] text-slate-700">
                      /
                    </kbd>{" "}
                    to filter
                  </span>
                </div>
                <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-slate-900">
                  Your work
                </h1>
                <p className="mt-0.5 text-[13px] text-slate-500">
                  Cross-project focus cockpit for open assignments, recent
                  views, and pinned priorities.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  asChild
                  size="sm"
                  className="h-8 gap-1 rounded-[4px] bg-[#0052CC] text-xs font-semibold text-white hover:bg-[#0747A6]"
                >
                  <Link href="/projects">
                    <div className="flex items-center gap-1">
                      All projects
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </div>
                  </Link>
                </Button>
              </div>
            </div>

            <Separator className="my-4 bg-slate-200/80" />

            {/* Telemetry Bar: chỉ hiện khi đủ data, nếu không hiện skeleton */}
            {!isDataReady ? (
              <div
                role="status"
                aria-label="Loading metrics"
                className="grid grid-cols-2 gap-3 sm:grid-cols-4"
              >
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-[70px] animate-pulse rounded-[4px] border border-slate-200/80 bg-slate-50"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <MetricChip
                  label="Open assigned"
                  value={metrics.totalOpen}
                  hint={`across ${metrics.activeProjects} projects`}
                  accent="text-slate-900"
                />
                <MetricChip
                  label="In progress"
                  value={metrics.inProgress}
                  hint={`${metrics.workloadRatio}% momentum`}
                  accent="text-[#0052CC]"
                />
                <MetricChip
                  label="Up next (To Do)"
                  value={metrics.todo}
                  hint="queued items"
                  accent="text-slate-700"
                />
                <MetricChip
                  label="Starred & Recent"
                  value={starredIds.size}
                  hint={`${viewedItems.length} viewed locally`}
                  accent="text-amber-700"
                />
              </div>
            )}
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <Card className="mt-4 rounded-[4px] border-red-200 bg-red-50 shadow-none">
            <CardContent className="flex items-center justify-between gap-3 py-3 text-xs text-red-700">
              <span>{error}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadWork()}
                className="h-7 rounded-[4px] border-red-300 bg-white text-xs text-red-700 hover:bg-red-50"
              >
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {partialWarning && !error && (
          <Card className="mt-4 rounded-[4px] border-amber-200 bg-amber-50 shadow-none">
            <CardContent className="py-2.5 text-xs text-amber-900">
              {partialWarning}
            </CardContent>
          </Card>
        )}

        {/* Recent Projects */}
        <section className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                Recent projects
              </h2>
              {isDataReady && (
                <Badge
                  variant="secondary"
                  className="h-5 rounded-[3px] bg-slate-100 px-1.5 text-[11px] font-semibold text-slate-700"
                >
                  {projects.length} accessible
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-500">
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setProjectFilter("ALL");
                  }}
                  className="cursor-pointer font-medium text-[#0052CC] hover:underline"
                >
                  Reset filters
                </button>
              )}
              <Link
                href="/projects"
                className="font-medium text-[#0052CC] hover:underline"
              >
                View all projects
              </Link>
            </div>
          </div>

          {!isDataReady ? (
            <div
              role="status"
              aria-label="Loading recent projects"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              {[1, 2, 3, 4].map((n) => (
                <Card
                  key={n}
                  className="h-[152px] animate-pulse rounded-[4px] border-slate-200 bg-slate-50/70 shadow-none"
                />
              ))}
            </div>
          ) : projects.length === 0 ? (
            <Card className="rounded-[4px] border-dashed border-slate-300 bg-slate-50/60 shadow-none">
              <CardContent className="flex flex-wrap items-center justify-between gap-3 py-6 text-[13px] text-slate-600">
                <span>
                  No projects are available in your workspaces yet. Create or
                  join a workspace to start tracking issues.
                </span>
                <Link
                  href="/projects"
                  className="inline-flex h-8 items-center rounded-[4px] bg-[#0052CC] px-3 text-xs font-semibold text-white hover:bg-[#0747A6]"
                >
                  Browse projects
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {projects.slice(0, 8).map((project) => {
                const projectIssues = assignedIssues.filter(
                  (issue) => issue.projectId === project.id,
                );
                const openCount = projectIssues.length;
                const inProgressCount = projectIssues.filter(
                  (issue) =>
                    getStatusGroupKey(issue.statusCategory) === "IN_PROGRESS",
                ).length;
                const progressPct =
                  openCount > 0
                    ? Math.round((inProgressCount / openCount) * 100)
                    : 0;
                const isSelected = projectFilter === project.id;

                return (
                  <Card
                    key={project.id}
                    className={cn(
                      "group flex h-full flex-col justify-between overflow-hidden rounded-[4px] border-slate-200 bg-white shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md",
                      isSelected && "border-[#0052CC] ring-1 ring-[#0052CC]/30",
                    )}
                  >
                    <div className="h-1 w-full bg-gradient-to-r from-[#0052CC] to-[#2684FF] opacity-80" />

                    <CardHeader className="space-y-3 p-3.5 pb-2.5">
                      <div className="flex items-start gap-3">
                        <Link
                          href={`/projects/${project.id}/board`}
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] transition-transform group-hover:scale-[1.03]",
                            getProjectAccent(project.key),
                          )}
                        >
                          <FolderKanban className="h-4 w-4" />
                        </Link>

                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/projects/${project.id}/board`}
                            className="block focus:outline-none"
                          >
                            <CardTitle className="truncate text-[13px] font-semibold text-slate-900 group-hover:text-[#0052CC]">
                              {project.name}
                            </CardTitle>
                          </Link>
                          <CardDescription className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                            <span className="rounded-[2px] bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                              {project.key}
                            </span>
                            <span className="truncate">
                              {project.projectTypeKey || "Software project"}
                            </span>
                          </CardDescription>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="secondary"
                            className={cn(
                              "h-5 rounded-[3px] px-1.5 text-[10px] font-semibold",
                              openCount > 0
                                ? "bg-[#E9F2FF] text-[#0052CC]"
                                : "bg-slate-100 text-slate-600",
                            )}
                          >
                            {openCount} open
                          </Badge>
                          {inProgressCount > 0 && (
                            <Badge
                              variant="secondary"
                              className="h-5 rounded-[3px] bg-emerald-100 px-1.5 text-[10px] font-semibold text-emerald-800"
                            >
                              {inProgressCount} active
                            </Badge>
                          )}
                        </div>

                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#0052CC] transition-all duration-300"
                            style={{
                              width: `${openCount > 0 ? Math.max(progressPct, 12) : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    </CardHeader>

                    <div className="flex items-center justify-between border-t border-slate-100 px-3.5 py-2 text-[11px]">
                      <div className="flex items-center gap-2 font-medium text-slate-600">
                        <Link
                          href={`/projects/${project.id}/board`}
                          className="hover:text-[#0052CC] hover:underline"
                        >
                          Board
                        </Link>
                        <span className="text-slate-300">·</span>
                        <Link
                          href={`/projects/${project.id}/list`}
                          className="hover:text-[#0052CC] hover:underline"
                        >
                          List
                        </Link>
                        <span className="text-slate-300">·</span>
                        <Link
                          href={`/projects/${project.id}/issues`}
                          className="hover:text-[#0052CC] hover:underline"
                        >
                          Issues
                        </Link>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setProjectFilter((prev) =>
                            prev === project.id ? "ALL" : project.id,
                          )
                        }
                        className={cn(
                          "cursor-pointer rounded-[3px] px-1.5 py-0.5 text-[10px] font-semibold transition-colors",
                          isSelected
                            ? "bg-[#0052CC] text-white"
                            : "text-slate-500 hover:bg-slate-100 hover:text-slate-900",
                        )}
                      >
                        {isSelected ? "Filtered" : "Filter"}
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* Tabs + Filter & Layout Controls */}
        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as WorkTab)}
          className="mt-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
            <TabsList className="h-auto justify-start gap-6 rounded-none border-b-0 bg-transparent p-0">
              {tabs.map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="rounded-none border-b-2 border-transparent px-0 py-2.5 text-xs font-semibold text-slate-600 data-[state=active]:border-[#0052CC] data-[state=active]:bg-transparent data-[state=active]:text-[#0052CC] data-[state=active]:shadow-none"
                >
                  <span className="flex items-center gap-1.5">
                    {tab.label}
                    {typeof tab.count === "number" && (
                      <Badge
                        variant="secondary"
                        className="h-[18px] min-w-5 justify-center rounded-full bg-slate-100 px-1.5 text-[11px] font-semibold text-slate-700"
                      >
                        {tab.count}
                      </Badge>
                    )}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>

            <div className="flex flex-wrap items-center gap-2 pb-2">
              <div className="relative w-52">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter key, summary..."
                  className="h-8 rounded-[4px] border-slate-200 bg-white pr-7 pl-8 text-xs text-slate-900 focus-visible:border-[#0052CC]"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear filter"
                    onClick={() => setQuery("")}
                    className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {projects.length > 1 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 rounded-[4px] border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Filter className="h-3.5 w-3.5" />
                      <span className="max-w-[130px] truncate">
                        {selectedProjectName}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-56 rounded-[4px] border-slate-200"
                  >
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className="text-[11px] text-slate-500">
                        Filter by project
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => setProjectFilter("ALL")}>
                        All projects
                      </DropdownMenuItem>
                      {projects.map((p) => (
                        <DropdownMenuItem
                          key={p.id}
                          onClick={() => setProjectFilter(p.id)}
                        >
                          <span className="truncate">{p.name}</span>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              <div className="inline-flex h-8 items-center rounded-[4px] border border-slate-200 bg-white p-0.5">
                <button
                  type="button"
                  aria-label="Group by status"
                  onClick={() => setQueueLayout("grouped")}
                  className={cn(
                    "inline-flex h-7 cursor-pointer items-center gap-1 rounded-[3px] px-2 text-[11px] font-medium transition-colors",
                    queueLayout === "grouped"
                      ? "bg-[#E9F2FF] text-[#0052CC]"
                      : "text-slate-600 hover:text-slate-900",
                  )}
                >
                  <Layers className="h-3.5 w-3.5" />
                  Grouped
                </button>
                <button
                  type="button"
                  aria-label="Flat list"
                  onClick={() => setQueueLayout("flat")}
                  className={cn(
                    "inline-flex h-7 cursor-pointer items-center gap-1 rounded-[3px] px-2 text-[11px] font-medium transition-colors",
                    queueLayout === "flat"
                      ? "bg-[#E9F2FF] text-[#0052CC]"
                      : "text-slate-600 hover:text-slate-900",
                  )}
                >
                  <List className="h-3.5 w-3.5" />
                  Flat
                </button>
              </div>
            </div>
          </div>

          <TabsContent value="assigned" className="mt-3">
            {!isDataReady ? (
              <IssueRowsSkeleton />
            ) : visibleAssigned.length === 0 ? (
              <EmptyState
                icon={<CheckSquare className="h-7 w-7" />}
                title={
                  hasActiveFilter
                    ? "No matching issues"
                    : "No open issues assigned to you"
                }
                description={
                  hasActiveFilter
                    ? "Try clearing your search filter or selecting another project."
                    : "Open issues assigned to you across projects you can access will appear here."
                }
              />
            ) : (
              <IssueQueueSection
                items={visibleAssigned}
                layout={queueLayout}
                starredIds={starredIds}
                onToggleStar={toggleStar}
                onOpenItem={recordViewed}
              />
            )}
          </TabsContent>

          <TabsContent value="worked-on" className="mt-3">
            {!isDataReady ? (
              <IssueRowsSkeleton />
            ) : (
              <EmptyState
                icon={<Clock className="h-7 w-7" />}
                title="Activity history is unavailable"
                description="The backend does not currently provide a personal work activity feed."
              />
            )}
          </TabsContent>

          <TabsContent value="viewed" className="mt-3">
            {!isDataReady ? (
              <IssueRowsSkeleton />
            ) : visibleViewed.length === 0 ? (
              <EmptyState
                icon={<History className="h-7 w-7" />}
                title="No recently viewed issues"
                description="Issues you click from Your work will be saved locally here for quick access."
              />
            ) : (
              <IssueQueueSection
                items={visibleViewed}
                layout="flat"
                starredIds={starredIds}
                onToggleStar={toggleStar}
                onOpenItem={recordViewed}
              />
            )}
          </TabsContent>

          <TabsContent value="starred" className="mt-3">
            {!isDataReady ? (
              <IssueRowsSkeleton />
            ) : starredIssues.length === 0 ? (
              <EmptyState
                icon={<Star className="h-7 w-7" />}
                title="No starred issues yet"
                description="Click the star icon on any issue row to pin it here."
              />
            ) : (
              <IssueQueueSection
                items={starredIssues}
                layout={queueLayout}
                starredIds={starredIds}
                onToggleStar={toggleStar}
                onOpenItem={recordViewed}
              />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function MetricChip({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: number;
  hint: string;
  accent: string;
}) {
  return (
    <div className="rounded-[4px] border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          {label}
        </span>
        <LayoutGrid className="h-3.5 w-3.5 text-slate-400" />
      </div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className={cn("text-xl font-bold tabular-nums", accent)}>
          {value}
        </span>
        <span className="truncate text-[11px] text-slate-500">{hint}</span>
      </div>
    </div>
  );
}

function IssueQueueSection({
  items,
  layout,
  starredIds,
  onToggleStar,
  onOpenItem,
}: {
  items: WorkItem[];
  layout: QueueLayout;
  starredIds: Set<string>;
  onToggleStar: (id: string) => void;
  onOpenItem: (item: WorkItem) => void;
}) {
  if (layout === "flat") {
    return (
      <Card className="overflow-hidden rounded-[4px] border-slate-200 bg-white shadow-2xs">
        <ScrollArea className="max-h-[560px]">
          <IssueRows
            items={items}
            starredIds={starredIds}
            onToggleStar={onToggleStar}
            onOpenItem={onOpenItem}
          />
        </ScrollArea>
      </Card>
    );
  }

  const grouped = STATUS_GROUPS.map((group) => ({
    ...group,
    rows: items.filter(
      (item) => getStatusGroupKey(item.statusCategory) === group.key,
    ),
  })).filter((group) => group.rows.length > 0);

  return (
    <div className="space-y-3">
      {grouped.map((group) => (
        <Card
          key={group.key}
          className="overflow-hidden rounded-[4px] border-slate-200 bg-white shadow-2xs"
        >
          <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50/80 px-4 py-2">
            <div className="flex items-center gap-2">
              <span className={cn("h-2 w-2 rounded-full", group.dotClass)} />
              <span className="text-[11px] font-bold tracking-wider text-slate-700 uppercase">
                {group.label}
              </span>
              <Badge
                variant="secondary"
                className={cn(
                  "h-4 rounded-[3px] px-1.5 text-[10px] font-semibold",
                  group.badgeClass,
                )}
              >
                {group.rows.length}
              </Badge>
            </div>
          </div>
          <IssueRows
            items={group.rows}
            starredIds={starredIds}
            onToggleStar={onToggleStar}
            onOpenItem={onOpenItem}
          />
        </Card>
      ))}
    </div>
  );
}

function IssueRows({
  items,
  starredIds,
  onToggleStar,
  onOpenItem,
}: {
  items: WorkItem[];
  starredIds: Set<string>;
  onToggleStar: (id: string) => void;
  onOpenItem: (item: WorkItem) => void;
}) {
  return (
    <ul className="divide-y divide-slate-100">
      {items.map((item) => {
        const isStarred = starredIds.has(item.id);
        return (
          <li
            key={item.id}
            className="group flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-slate-50"
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={isStarred ? "Unstar issue" : "Star issue"}
              onClick={() => onToggleStar(item.id)}
              className="h-7 w-7 shrink-0 rounded-[3px] text-slate-400 hover:bg-slate-100 hover:text-[#FFAB00]"
            >
              <Star
                className={cn(
                  "h-3.5 w-3.5",
                  isStarred && "fill-[#FFAB00] text-[#FFAB00]",
                )}
              />
            </Button>

            <Link
              href={`/projects/${item.projectId}/issues`}
              onClick={() => onOpenItem(item)}
              className="flex min-w-0 flex-1 items-center gap-3"
            >
              <CheckSquare className="h-4 w-4 shrink-0 fill-[#4C9AFF] text-white" />
              <span className="shrink-0 font-mono text-[11px] font-semibold text-[#0052CC] group-hover:underline">
                {item.issueKey}
              </span>
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-slate-900 group-hover:text-[#0052CC]">
                {item.summary}
              </span>
            </Link>

            <span className="hidden shrink-0 rounded-[3px] bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline">
              {item.projectName}
            </span>

            <Badge
              variant="secondary"
              className={cn(
                "shrink-0 rounded-[3px] px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase",
                getStatusLozengeClass(item.statusCategory),
              )}
            >
              {item.statusName}
            </Badge>
          </li>
        );
      })}
    </ul>
  );
}

function IssueRowsSkeleton() {
  return (
    <Card
      role="status"
      aria-label="Loading issues"
      className="divide-y divide-slate-100 overflow-hidden rounded-[4px] border-slate-200 bg-white shadow-2xs"
    >
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="flex items-center gap-3 px-4 py-3">
          <div className="h-4 w-4 animate-pulse rounded bg-slate-100" />
          <div className="h-3.5 w-16 animate-pulse rounded bg-slate-100" />
          <div className="h-3.5 flex-1 animate-pulse rounded bg-slate-100" />
          <div className="h-5 w-16 animate-pulse rounded bg-slate-100" />
        </div>
      ))}
    </Card>
  );
}

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Card className="rounded-[4px] border-dashed border-slate-300 bg-slate-50/60 shadow-none">
      <CardContent className="flex flex-col items-center justify-center py-14 text-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white text-slate-500 ring-1 ring-slate-200">
          {icon}
        </div>
        <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 max-w-md text-[13px] text-slate-500">
          {description}
        </p>
        <Button
          asChild
          size="sm"
          className="mt-4 h-8 rounded-[4px] bg-[#0052CC] px-4 text-xs font-semibold text-white hover:bg-[#0747A6]"
        >
          <Link href="/projects">Browse projects</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
