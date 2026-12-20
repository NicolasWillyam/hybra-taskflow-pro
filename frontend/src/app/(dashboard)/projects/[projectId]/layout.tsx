"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { Project } from "@/domain/entities/project.entity";
import { ApiError } from "@/infrastructure/http/http-client";
import { container } from "@/infrastructure/config/container";
import { PageSpinner } from "@/presentation/components/ui/PageSpinner";
import { ProjectWorkspaceBlocked } from "@/presentation/components/projects/ProjectWorkspaceBlocked";
import { useWorkspaceContext } from "@/presentation/providers/WorkspaceProvider";
import { Button } from "@/components/ui/button";

type ProjectLookup =
  | { projectId: string; project: Project; workspaceAccessible: boolean }
  | { projectId: string; error: "denied" | "unavailable" };

export default function ProjectWorkspaceGateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { projectId } = useParams<{ projectId: string }>();
  const {
    workspaces,
    activeWorkspace,
    isLoading: workspacesLoading,
    error: workspacesError,
    refreshWorkspaces,
    selectWorkspace,
  } = useWorkspaceContext();
  const [lookup, setLookup] = useState<ProjectLookup | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (workspacesLoading || workspacesError) return;
    let active = true;

    void container.repositories.project
      .getProjectById(projectId)
      .then((project) => {
        if (!active) return;
        const workspaceId = project.workspaceId;
        const workspaceAccessible = Boolean(
          workspaceId &&
          workspaces.some(
            (workspace) =>
              workspace.id === workspaceId && workspace.status === "ACTIVE",
          ),
        );

        if (workspaceAccessible && workspaceId) {
          selectWorkspace(workspaceId);
        }

        setLookup({ projectId, project, workspaceAccessible });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLookup({
          projectId,
          error:
            error instanceof ApiError &&
            (error.status === 403 || error.status === 404)
              ? "denied"
              : "unavailable",
        });
      });

    return () => {
      active = false;
    };
  }, [
    projectId,
    retry,
    workspacesLoading,
    workspacesError,
    workspaces,
    selectWorkspace,
  ]);

  if (workspacesLoading) {
    return <PageSpinner fullScreen label="Checking workspace access…" />;
  }

  if (workspacesError) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 px-6 py-12 text-center">
        <h1 className="text-lg font-semibold text-slate-900">
          Workspace access could not be checked
        </h1>
        <p className="text-sm text-slate-600">
          Retry the workspace request before opening this Project.
        </p>
        <Button onClick={() => void refreshWorkspaces()}>Retry</Button>
      </main>
    );
  }

  if (!lookup || lookup.projectId !== projectId) {
    return <PageSpinner fullScreen label="Checking Project access…" />;
  }

  if ("error" in lookup) {
    return lookup.error === "denied" ? (
      <ProjectWorkspaceBlocked />
    ) : (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 px-6 py-12 text-center">
        <h1 className="text-lg font-semibold text-slate-900">
          Project access could not be checked
        </h1>
        <p className="text-sm text-slate-600">
          Check your connection and retry. Project data stays closed until
          access is confirmed.
        </p>
        <Button onClick={() => setRetry((value) => value + 1)}>Retry</Button>
      </main>
    );
  }

  if (!lookup.workspaceAccessible) {
    return <ProjectWorkspaceBlocked />;
  }

  if (activeWorkspace?.id !== lookup.project.workspaceId) {
    return (
      <PageSpinner fullScreen label="Switching to the Project workspace…" />
    );
  }

  return children;
}
