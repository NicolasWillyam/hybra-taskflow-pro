"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Calendar,
  FileSpreadsheet,
  FileText,
  GanttChartSquare,
  GitPullRequestDraft,
  Kanban,
  List,
  ListTodo,
  Paperclip,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const PROJECT_TABS = [
  { name: "Summary", slug: "summary", icon: BarChart3 },
  { name: "People", slug: "people", icon: BarChart3 },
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

export type ProjectTabName = (typeof PROJECT_TABS)[number]["name"];

interface ProjectTabsBarProps {
  projectId: string;
  basePath?: string; // VD: "/projects" hoặc "/w/my-ws/projects"
  activeTab?: string;
  onTabChange?: (tabName: string) => void;
  className?: string;
}

export function ProjectTabsBar({
  projectId,
  basePath = "/projects",
  activeTab,
  onTabChange,
  className,
}: ProjectTabsBarProps) {
  const pathname = usePathname();
  const prefix = `${basePath.replace(/\/$/, "")}/${encodeURIComponent(projectId)}`;

  return (
    <div
      role="tablist"
      aria-label="Project views"
      className={cn(
        "flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-white px-6",
        className,
      )}
    >
      {PROJECT_TABS.map(({ name, slug, icon: Icon }) => {
        const href = `${prefix}/${slug}`;
        const isActive = activeTab
          ? activeTab === name
          : pathname === href || pathname?.startsWith(`${href}/`);

        const content = (
          <>
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span>{name}</span>
            {isActive && (
              <span className="absolute right-0 bottom-0 left-0 h-[2.5px] rounded-t-full bg-[#0052CC]" />
            )}
          </>
        );

        if (onTabChange) {
          return (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(name)}
              className={cn(
                "relative flex shrink-0 cursor-pointer items-center gap-1.5 px-3 py-2 text-[13px] font-medium transition-colors",
                isActive
                  ? "text-[#0052CC]"
                  : "text-slate-600 hover:text-slate-900",
              )}
            >
              {content}
            </button>
          );
        }

        return (
          <Link
            key={name}
            href={href}
            role="tab"
            aria-selected={isActive}
            className={cn(
              "relative flex shrink-0 items-center gap-1.5 px-3 py-2 text-[13px] font-medium transition-colors",
              isActive
                ? "text-[#0052CC]"
                : "text-slate-600 hover:text-slate-900",
            )}
          >
            {content}
          </Link>
        );
      })}
    </div>
  );
}
