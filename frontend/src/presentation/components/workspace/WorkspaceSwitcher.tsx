"use client";

import { useWorkspaceContext } from "@/presentation/providers/WorkspaceProvider";

export function WorkspaceSwitcher() {
  const { workspaces, selectedWorkspaceId, selectWorkspace, isLoading, error } =
    useWorkspaceContext();
  const activeWorkspaces = workspaces.filter(
    (workspace) => workspace.status === "ACTIVE",
  );

  return (
    <div className="ml-1 flex h-8 min-w-0 max-w-64 items-center rounded-md border border-slate-200 bg-white px-2 text-[13px] text-slate-700">
      <label className="min-w-0">
        <span className="sr-only">Active workspace</span>
        <select
          aria-label="Active workspace"
          aria-describedby="workspace-project-scope-note"
          value={selectedWorkspaceId}
          disabled={isLoading || activeWorkspaces.length === 0}
          onChange={(event) => selectWorkspace(event.target.value)}
          className="min-w-0 max-w-36 bg-transparent font-medium outline-none disabled:cursor-not-allowed disabled:text-slate-400"
        >
          <option value="">
            {isLoading
              ? "Loading workspaces..."
              : error
                ? "Workspaces unavailable"
                : "No workspace"}
          </option>
          {activeWorkspaces.map((workspace) => (
            <option key={workspace.id} value={workspace.id}>
              {workspace.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
