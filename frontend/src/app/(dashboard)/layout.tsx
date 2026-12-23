"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  Calendar,
  ChevronDown,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  GanttChartSquare,
  GitPullRequestDraft,
  HelpCircle,
  Kanban,
  KeyRound,
  LayoutGrid,
  List,
  ListTodo,
  LogOut,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/presentation/hooks/useAuth";
import { PageSpinner } from "@/presentation/components/ui/PageSpinner";
import { WorkspaceSwitcher } from "@/presentation/components/workspace/WorkspaceSwitcher";
import {
  WorkspaceProvider,
  useWorkspaceContext,
} from "@/presentation/providers/WorkspaceProvider";
import { APP_ROUTES } from "@/shared/constants/routes";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

const WORKS_PATH = APP_ROUTES.WORKS ?? "/works";

const NAV_ITEMS = [
  { label: "Your work", href: WORKS_PATH },
  { label: "Workspaces", href: APP_ROUTES.WORKSPACES },
  { label: "All projects", href: APP_ROUTES.PROJECTS },
] as const;

export const TABS = [
  { name: "Summary", slug: "summary", icon: BarChart3 },
  { name: "People", slug: "people", icon: Users },
  { name: "Board", slug: "board", icon: Kanban },
  { name: "List", slug: "list", icon: List },
  { name: "Calendar", slug: "calendar", icon: Calendar },
  { name: "Timeline", slug: "timeline", icon: GanttChartSquare },
  { name: "Approvals", slug: "approvals", icon: GitPullRequestDraft },
  { name: "Forms", slug: "forms", icon: FileSpreadsheet },
  { name: "Pages", slug: "pages", icon: FileText },
  { name: "Attachments", slug: "attachments", icon: Paperclip },
  { name: "Issues", slug: "issues", icon: ListTodo },
] as const;

function extractProjectContext(pathname: string | null): {
  projectId: string;
  basePath: string;
} | null {
  if (!pathname) return null;

  const wsMatch = pathname.match(/^(\/w\/[^/]+\/projects)\/([^/]+)/);
  if (wsMatch) {
    return {
      basePath: wsMatch[1],
      projectId: decodeURIComponent(wsMatch[2]),
    };
  }

  const directMatch = pathname.match(/^(\/projects)\/([^/]+)/);
  if (directMatch) {
    return {
      basePath: directMatch[1],
      projectId: decodeURIComponent(directMatch[2]),
    };
  }

  return null;
}

function getInitials(name: string, email?: string): string {
  const source = name.trim() || email?.split("@")[0] || "U";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading)
    return <PageSpinner fullScreen label="Restoring your session..." />;
  if (!isAuthenticated) return null;

  return (
    <WorkspaceProvider>
      <DashboardShell>{children}</DashboardShell>
    </WorkspaceProvider>
  );
}

function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { user: authUser, logout } = useAuth();
  const { workspaces, activeWorkspace } = useWorkspaceContext();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);

  const projectCtx = useMemo(() => extractProjectContext(pathname), [pathname]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (event.key === "/" && !isTyping) {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (
        event.key === "Escape" &&
        document.activeElement === searchInputRef.current
      ) {
        setSearchQuery("");
        searchInputRef.current?.blur();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const displayName =
    authUser?.fullName || authUser?.email.split("@")[0] || "Member";
  const email = authUser?.email ?? "";
  const avatarSrc = authUser?.avatarUrl;
  const initials = useMemo(
    () => getInitials(displayName, email),
    [displayName, email],
  );

  const primaryRole = authUser?.roles[0] ?? null;

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleFeedbackClick = () => {
    setFeedbackSent(true);
    window.setTimeout(() => setFeedbackSent(false), 2500);
  };

  const activeWorkspaces = useMemo(
    () => workspaces.filter((workspace) => workspace.status === "ACTIVE"),
    [workspaces],
  );

  return (
    <TooltipProvider delay={150}>
      <div className="flex h-screen w-full flex-col overflow-hidden bg-white text-slate-900">
        <header className="sticky top-0 z-40 flex h-12 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-3 transition-colors">
          <div className="flex items-center gap-1.5">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Switch apps and toggle sidebar"
                    className="h-8 w-8 rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    onClick={() => setSidebarOpen((prev) => !prev)}
                  />
                }
              >
                <LayoutGrid className="h-4 w-4" />
              </TooltipTrigger>
              <TooltipContent>Switch apps &amp; toggle sidebar</TooltipContent>
            </Tooltip>

            <Link
              href={WORKS_PATH}
              className="flex items-center gap-2 rounded-md px-2 py-1 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded bg-brand text-white shadow-xs">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <span className="tracking-tight">Hybra</span>
            </Link>

            <WorkspaceSwitcher />

            <nav className="ml-2 hidden items-center gap-0.5 lg:flex">
              {NAV_ITEMS.map(({ label, href }) => {
                const isActive =
                  pathname === href || pathname?.startsWith(`${href}/`);

                return (
                  <DropdownMenu key={label}>
                    <div className="group/nav flex items-center">
                      <Link
                        href={href}
                        className={cn(
                          buttonVariants({ variant: "ghost", size: "sm" }),
                          "h-8 rounded-r-none px-2.5 text-[13px] font-medium transition-all duration-150 hover:bg-slate-100",
                          isActive
                            ? "font-semibold text-brand"
                            : "text-slate-600 hover:text-slate-900",
                        )}
                      >
                        {label}
                      </Link>

                      <DropdownMenuTrigger
                        render={
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`${label} quick menu`}
                            className={cn(
                              "-ml-1 h-8 w-6 rounded-l-none px-0 text-slate-500 transition-all duration-150 hover:bg-slate-100 hover:text-slate-900 data-[state=open]:bg-brand-subtle data-[state=open]:text-brand",
                              isActive && "text-brand",
                            )}
                          />
                        }
                      >
                        <ChevronDown className="h-3.5 w-3.5 opacity-75 transition-transform duration-150 group-data-[state=open]/nav:rotate-180" />
                      </DropdownMenuTrigger>
                    </div>

                    <DropdownMenuContent
                      align="start"
                      className="animate-in fade-in-0 zoom-in-95 w-56"
                    >
                      <DropdownMenuGroup>
                        <DropdownMenuLabel>{label}</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          render={<Link href={href}>Open {label}</Link>}
                        />
                        {label === "Workspaces"
                          ? activeWorkspaces
                              .slice(0, 5)
                              .map((workspace) => (
                                <DropdownMenuItem
                                  key={workspace.id}
                                  render={
                                    <Link
                                      href={APP_ROUTES.WORKSPACE_DETAIL(
                                        workspace.id,
                                      )}
                                    >
                                      {workspace.name}
                                    </Link>
                                  }
                                />
                              ))
                          : null}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          render={
                            <Link
                              href={
                                label === "Workspaces"
                                  ? APP_ROUTES.WORKSPACES
                                  : href
                              }
                            >
                              {label === "Workspaces"
                                ? "View all workspaces"
                                : `Open ${label}`}
                            </Link>
                          }
                        />
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                );
              })}
            </nav>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    size="sm"
                    className="ml-1.5 h-8 gap-1 rounded-[3px] bg-brand px-3 text-[13px] font-semibold text-white shadow-xs transition-all duration-150 hover:bg-brand-hover active:scale-[0.98]"
                  />
                }
              >
                Create
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Create new</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    render={
                      <Link href={APP_ROUTES.WORKSPACE_CREATE}>
                        New Personal Workspace
                      </Link>
                    }
                  />
                  <DropdownMenuItem disabled>
                    Project creation needs workspace support in the API
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative hidden w-44 md:block lg:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search"
                className="h-8 rounded-[3px] border-slate-300 bg-white pr-7 pl-8 text-[13px] transition-all focus-visible:border-[#2684FF] focus-visible:ring-2 focus-visible:ring-[#2684FF]/20"
              />
              {searchQuery ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Notifications"
                    className="h-8 w-8 rounded-full text-slate-600 hover:bg-slate-100"
                  />
                }
              >
                <Bell className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Notifications</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    render={
                      <Link href={APP_ROUTES.SETTINGS_AUDIT_LOGS}>
                        View recent workspace activity
                      </Link>
                    }
                  />
                  <DropdownMenuItem
                    render={
                      <Link href={WORKS_PATH}>Check assigned work items</Link>
                    }
                  />
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Help"
                    className="h-8 w-8 rounded-full text-slate-600 hover:bg-slate-100"
                  />
                }
              >
                <HelpCircle className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Help &amp; shortcuts</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => searchInputRef.current?.focus()}
                  >
                    Press / to quick search
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    render={
                      <Link href={APP_ROUTES.SETTINGS_SECURITY}>
                        Security &amp; active sessions
                      </Link>
                    }
                  />
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Link
                    href={APP_ROUTES.SETTINGS_PROFILE}
                    aria-label="Settings"
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "icon" }),
                      "h-8 w-8 rounded-full text-slate-600 hover:bg-slate-100",
                    )}
                  />
                }
              >
                <Settings className="h-4 w-4" />
              </TooltipTrigger>
              <TooltipContent>Settings</TooltipContent>
            </Tooltip>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label="Account menu"
                    className="inline-flex h-8 items-center gap-1.5 rounded-full pr-1.5 pl-0.5 transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-[#2684FF]/30 focus-visible:outline-none"
                  />
                }
              >
                <Avatar className="h-7 w-7 cursor-pointer border border-slate-200 transition-transform hover:scale-105">
                  {avatarSrc ? (
                    <AvatarImage src={avatarSrc} alt={displayName} />
                  ) : null}
                  <AvatarFallback className="bg-slate-900 text-[11px] font-semibold text-white">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-72 rounded-[6px] border-slate-200 p-1.5 shadow-lg"
              >
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="px-2 py-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Account
                  </DropdownMenuLabel>

                  <div className="mb-1.5 flex items-center gap-2.5 rounded-[4px] bg-slate-50 px-2.5 py-2">
                    <Avatar className="h-9 w-9 shrink-0 border border-slate-200">
                      {avatarSrc ? (
                        <AvatarImage src={avatarSrc} alt={displayName} />
                      ) : null}
                      <AvatarFallback className="bg-slate-900 text-xs font-semibold text-white">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-[13px] font-semibold text-slate-900">
                          {displayName}
                        </p>
                        {primaryRole ? (
                          <Badge
                            variant="secondary"
                            className="rounded-[3px] bg-brand-subtle px-1.5 py-0 text-[10px] font-semibold text-brand"
                          >
                            {primaryRole}
                          </Badge>
                        ) : null}
                      </div>
                      {email ? (
                        <p className="truncate text-xs text-slate-500">
                          {email}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                <DropdownMenuGroup>
                  <DropdownMenuLabel className="px-2 py-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Settings
                  </DropdownMenuLabel>

                  <DropdownMenuItem
                    className="cursor-pointer py-2"
                    render={
                      <Link
                        href={APP_ROUTES.SETTINGS_PROFILE}
                        className="flex items-center gap-2.5 text-[13px]"
                      >
                        <UserIcon className="h-4 w-4 text-slate-500" />
                        <span>Profile</span>
                      </Link>
                    }
                  />

                  <DropdownMenuItem
                    className="cursor-pointer py-2"
                    render={
                      <Link
                        href={APP_ROUTES.SETTINGS_SECURITY}
                        className="flex items-center gap-2.5 text-[13px]"
                      >
                        <KeyRound className="h-4 w-4 text-slate-500" />
                        <span>Security &amp; sessions</span>
                      </Link>
                    }
                  />

                  <DropdownMenuItem
                    className="cursor-pointer py-2"
                    render={
                      <Link
                        href={APP_ROUTES.SETTINGS_ACCESS_CONTROL}
                        className="flex items-center gap-2.5 text-[13px]"
                      >
                        <ShieldCheck className="h-4 w-4 text-slate-500" />
                        <span>Access control &amp; API keys</span>
                      </Link>
                    }
                  />

                  <DropdownMenuItem
                    className="cursor-pointer py-2"
                    render={
                      <Link
                        href={APP_ROUTES.SETTINGS_AUDIT_LOGS}
                        className="flex items-center gap-2.5 text-[13px]"
                      >
                        <Activity className="h-4 w-4 text-slate-500" />
                        <span>Audit logs</span>
                      </Link>
                    }
                  />
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="cursor-pointer py-2 text-[13px] font-medium text-red-600 focus:bg-red-50 focus:text-red-700"
                  >
                    <LogOut className="mr-2.5 h-4 w-4" />
                    <span>{isLoggingOut ? "Logging out..." : "Log out"}</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          <aside
            className={cn(
              "group/sidebar relative flex shrink-0 flex-col justify-between border-r border-border bg-canvas-subtle transition-all duration-200 ease-in-out",
              sidebarOpen ? "w-60" : "w-12",
            )}
          >
            {sidebarOpen ? (
              <>
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="flex items-center justify-between px-4 pt-5 pb-2">
                    <span className="text-base font-semibold tracking-tight text-slate-900">
                      Workspaces
                    </span>
                    <div className="flex items-center gap-1">
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Link
                              href={APP_ROUTES.WORKSPACE_CREATE}
                              aria-label="Create Personal Workspace"
                              className={cn(
                                buttonVariants({
                                  variant: "ghost",
                                  size: "icon",
                                }),
                                "h-7 w-7 rounded-md text-slate-600 hover:bg-slate-200/70",
                              )}
                            />
                          }
                        >
                          <Plus className="h-4 w-4" />
                        </TooltipTrigger>
                        <TooltipContent>
                          Create Personal Workspace
                        </TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label="Collapse sidebar"
                              onClick={() => setSidebarOpen(false)}
                              className="h-7 w-7 rounded-md text-slate-500 opacity-0 transition-opacity group-hover/sidebar:opacity-100 hover:bg-slate-200/70"
                            />
                          }
                        >
                          <PanelLeftClose className="h-4 w-4" />
                        </TooltipTrigger>
                        <TooltipContent>Collapse sidebar</TooltipContent>
                      </Tooltip>
                    </div>
                  </div>

                  <div className="px-4 pt-2 pb-1.5">
                    <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                      Accessible workspaces
                    </span>
                  </div>

                  <ScrollArea className="flex-1 px-2">
                    <div className="space-y-0.5">
                      {activeWorkspaces.map((workspace) => {
                        const isActive = pathname?.includes(
                          `/workspaces/${workspace.id}`,
                        );
                        return (
                          <Link
                            key={workspace.id}
                            href={APP_ROUTES.WORKSPACE_DETAIL(workspace.id)}
                            className={cn(
                              "flex items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-[13px] font-medium transition-all duration-150",
                              isActive
                                ? "bg-brand-subtle font-semibold text-brand"
                                : "text-slate-700 hover:bg-slate-200/60 hover:text-slate-900",
                            )}
                          >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] bg-blue-100 text-blue-700">
                              <Building2 className="h-3.5 w-3.5" />
                            </span>
                            <span className="truncate">{workspace.name}</span>
                          </Link>
                        );
                      })}
                    </div>

                    <Link
                      href={APP_ROUTES.WORKSPACES}
                      className="mt-2 flex items-center gap-2 rounded-[4px] px-2.5 py-2 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900"
                    >
                      Manage workspaces
                    </Link>

                    {projectCtx && (
                      <div className="mt-4 border-t border-slate-200/80 pt-3 pb-3">
                        <div className="mb-1.5 flex items-center gap-1.5 px-2">
                          <FolderKanban className="h-3.5 w-3.5 text-slate-500" />
                          <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                            Project views
                          </span>
                        </div>

                        <nav aria-label="Project tabs" className="space-y-0.5">
                          {TABS.map(({ name, slug, icon: Icon }) => {
                            const href = `${projectCtx.basePath}/${encodeURIComponent(
                              projectCtx.projectId,
                            )}/${slug}`;
                            const isActive =
                              pathname === href ||
                              pathname?.startsWith(`${href}/`);

                            return (
                              <Link
                                key={name}
                                href={href}
                                className={cn(
                                  "flex items-center gap-2.5 rounded-[4px] px-2.5 py-1.5 text-[13px] font-medium transition-all duration-150",
                                  isActive
                                    ? "bg-brand-subtle font-semibold text-brand"
                                    : "text-slate-700 hover:bg-slate-200/60 hover:text-slate-900",
                                )}
                              >
                                <Icon
                                  className={cn(
                                    "h-4 w-4 shrink-0",
                                    isActive ? "text-brand" : "text-slate-500",
                                  )}
                                />
                                <span className="truncate">{name}</span>
                              </Link>
                            );
                          })}
                        </nav>
                      </div>
                    )}
                  </ScrollArea>
                </div>

                <div className="border-t border-slate-200/80 p-4 text-center">
                  <p className="text-xs text-slate-500">
                    {activeWorkspace
                      ? `Active workspace: ${activeWorkspace.name}`
                      : "No active workspace"}
                  </p>
                  <button
                    type="button"
                    onClick={handleFeedbackClick}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-slate-900"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    {feedbackSent
                      ? "Thanks for your feedback!"
                      : "Give feedback"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex min-h-0 flex-1 flex-col items-center py-2.5">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Expand sidebar"
                          onClick={() => setSidebarOpen(true)}
                          className="h-8 w-8 rounded-md text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                        />
                      }
                    >
                      <PanelLeftOpen className="h-4 w-4" />
                    </TooltipTrigger>
                    <TooltipContent side="right">Expand sidebar</TooltipContent>
                  </Tooltip>

                  <ScrollArea className="mt-2 w-full flex-1 px-1.5">
                    <div className="flex flex-col items-center gap-1">
                      {activeWorkspaces.map((workspace) => {
                        const isActive = pathname?.includes(
                          `/workspaces/${workspace.id}`,
                        );
                        return (
                          <Tooltip key={workspace.id}>
                            <TooltipTrigger
                              render={
                                <Link
                                  href={APP_ROUTES.WORKSPACE_DETAIL(
                                    workspace.id,
                                  )}
                                  aria-label={workspace.name}
                                  className={cn(
                                    "flex h-8 w-8 items-center justify-center rounded-[4px] transition-colors",
                                    isActive
                                      ? "bg-brand-subtle text-brand"
                                      : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900",
                                  )}
                                />
                              }
                            >
                              <Building2 className="h-4 w-4" />
                            </TooltipTrigger>
                            <TooltipContent side="right">
                              {workspace.name}
                            </TooltipContent>
                          </Tooltip>
                        );
                      })}

                      {projectCtx && (
                        <>
                          <div className="my-1.5 h-px w-6 bg-slate-200" />
                          {TABS.map(({ name, slug, icon: Icon }) => {
                            const href = `${projectCtx.basePath}/${encodeURIComponent(
                              projectCtx.projectId,
                            )}/${slug}`;
                            const isActive =
                              pathname === href ||
                              pathname?.startsWith(`${href}/`);

                            return (
                              <Tooltip key={name}>
                                <TooltipTrigger
                                  render={
                                    <Link
                                      href={href}
                                      aria-label={name}
                                      className={cn(
                                        "flex h-8 w-8 items-center justify-center rounded-[4px] transition-colors",
                                        isActive
                                          ? "bg-brand-subtle text-brand"
                                          : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900",
                                      )}
                                    />
                                  }
                                >
                                  <Icon className="h-4 w-4" />
                                </TooltipTrigger>
                                <TooltipContent side="right">
                                  {name}
                                </TooltipContent>
                              </Tooltip>
                            );
                          })}
                        </>
                      )}
                    </div>
                  </ScrollArea>
                </div>

                <div className="flex flex-col items-center gap-1 border-t border-slate-200/80 py-2.5">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <button
                          type="button"
                          aria-label="Give feedback"
                          onClick={handleFeedbackClick}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[4px] text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                        />
                      }
                    >
                      <MessageSquarePlus className="h-4 w-4" />
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      {feedbackSent
                        ? "Thanks for your feedback!"
                        : "Give feedback"}
                    </TooltipContent>
                  </Tooltip>
                </div>
              </>
            )}
          </aside>

          <main className="flex min-w-0 flex-1 overflow-hidden bg-white">
            {children}
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
