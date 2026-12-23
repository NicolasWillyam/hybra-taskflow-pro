"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { container } from "@/infrastructure/config/container";
import { IssueDetailData } from "@/presentation/components/issue-detail/issue-detail.types";
import { ProjectIssuesHybridView } from "@/presentation/components/issues/ProjectIssuesView";

export default function ProjectIssuesPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params?.projectId ?? "";

  const [issues, setIssues] = useState<IssueDetailData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    setLoading(true);

    void container.useCases.listIssues
      .execute(projectId, { offset: 0, limit: 50 })
      .then((raw) => {
        if (cancelled) return;
        const list = Array.isArray(raw) ? raw : [];
        const mapped: IssueDetailData[] = list.map((dto, index) => {
          const item = dto as {
            id: string;
            projectId?: string;
            key?: string;
            issueNumber?: number;
            summary?: string;
            description?: string | null;
            statusId?: string | null;
            statusName?: string | null;
            statusCategory?: string | null;
            assigneeId?: string | null;
            reporterId?: string | null;
            dueDate?: string | null;
            createdAt?: string;
            updatedAt?: string;
          };

          return {
            id: item.id,
            key: item.key ?? `ISS-${item.issueNumber ?? index + 1}`,
            projectId: item.projectId ?? projectId,
            statusId: item.statusId ?? null,
            statusName: item.statusName ?? "To Do",
            statusCategory: item.statusCategory ?? "TO_DO",
            title: item.summary ?? `Issue ${index + 1}`,
            description: item.description ?? "",
            assigneeId: item.assigneeId ?? null,
            reporterId: item.reporterId ?? null,
            priority: "Medium",
            labels: [],
            dueDate: item.dueDate ?? null,
            timeTracking: {
              loggedText: "",
              remainingText: "",
              progressPercent: 0,
              includeChildIssues: true,
            },
            startDate: null,
            category: null,
            team: null,
            createdAgo: item.createdAt ?? "Just now",
            updatedAgo: item.updatedAt ?? "Just now",
            watchers: 1,
            likes: 0,
            childIssues: [],
            linkedIssues: [],
            attachments: [],
            activities: [],
          };
        });
        setIssues(mapped);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  if (loading) {
    return <div className="p-6 text-sm text-slate-500">Loading issues...</div>;
  }

  return (
    <ProjectIssuesHybridView
      projectId={projectId}
      projectTitle={projectId}
      issues={issues}
      onUpdateIssue={(updated) => {
        setIssues((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
      }}
      onQuickCreate={() => {}}
    />
  );
}
