"use client";

import React, { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Check,
  Clock,
  Copy,
  FolderKanban,
  Info,
  KeyRound,
  Settings2,
  ShieldAlert,
  Users,
} from "lucide-react";
import type { Workspace } from "@/domain/entities/workspace.entity";
import { container } from "@/infrastructure/config/container";
import { workspaceErrorMessage } from "@/infrastructure/http/workspace-error-message";
import { useWorkspaceContext } from "@/presentation/providers/WorkspaceProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import {
  WorkspaceErrorState,
  WorkspaceLoadingState,
  WorkspaceProjectScopeNotice,
} from "@/presentation/components/workspace/WorkspaceFeedback";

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
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

export function WorkspaceDetailView({
  workspaceId,
  mode,
}: {
  workspaceId: string;
  mode: "overview" | "settings";
}) {
  const router = useRouter();
  const { updateWorkspace, archiveWorkspace } = useWorkspaceContext();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loadedWorkspaceId, setLoadedWorkspaceId] = useState("");
  const [loadErrorMessage, setLoadErrorMessage] = useState<string | null>(null);
  const [failedWorkspaceId, setFailedWorkspaceId] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [name, setName] = useState("");
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [copiedField, setCopiedField] = useState<"slug" | "id" | null>(null);

  useEffect(() => {
    let active = true;
    void container.useCases.getWorkspace
      .execute(workspaceId)
      .then((result) => {
        if (!active) return;
        setWorkspace(result);
        setLoadedWorkspaceId(workspaceId);
        setName(result.name);
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadErrorMessage(
            workspaceErrorMessage(error, "Workspace could not be loaded."),
          );
          setFailedWorkspaceId(workspaceId);
        }
      });
    return () => {
      active = false;
    };
  }, [workspaceId, reloadKey]);

  const currentWorkspace = loadedWorkspaceId === workspaceId ? workspace : null;
  const loadError = failedWorkspaceId === workspaceId ? loadErrorMessage : null;
  const isLoading = currentWorkspace === null && loadError === null;
  const isArchived = currentWorkspace?.status === "ARCHIVED";

  function copyValue(value: string, field: "slug" | "id") {
    if (!value || typeof navigator === "undefined") return;
    void navigator.clipboard?.writeText(value);
    setCopiedField(field);
    window.setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev));
    }, 1800);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextName = name.trim();
    if (
      !currentWorkspace ||
      isSaving ||
      nextName.length < 2 ||
      nextName.length > 120
    ) {
      return;
    }

    setMutationError(null);
    setSuccessMessage(null);
    setIsSaving(true);
    try {
      const updated = await updateWorkspace(currentWorkspace.id, nextName);
      setWorkspace(updated);
      setName(updated.name);
      setSuccessMessage("Workspace settings saved.");
    } catch (error) {
      setMutationError(
        workspaceErrorMessage(error, "Workspace settings could not be saved."),
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleArchive() {
    if (!currentWorkspace || isArchiving) return;
    setMutationError(null);
    setSuccessMessage(null);
    setIsArchiving(true);
    try {
      await archiveWorkspace(currentWorkspace.id);
      setConfirmArchive(false);
      setSuccessMessage("Workspace archived.");
      setReloadKey((key) => key + 1);
      router.push("/workspaces");
    } catch (error) {
      setMutationError(
        workspaceErrorMessage(error, "Workspace could not be archived."),
      );
    } finally {
      setIsArchiving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-7 sm:px-8">
        <WorkspaceLoadingState />
      </div>
    );
  }

  if (loadError || !currentWorkspace) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-7 sm:px-8">
        <WorkspaceErrorState
          message={loadError ?? "Workspace could not be loaded."}
          onRetry={() => {
            setFailedWorkspaceId("");
            setReloadKey((key) => key + 1);
          }}
        />
      </div>
    );
  }

  const trimmedName = name.trim();
  const isDirty = trimmedName !== currentWorkspace.name;
  const isNameValid = trimmedName.length >= 2 && trimmedName.length <= 120;

  return (
    <div className="flex-1 overflow-y-auto bg-[#F4F5F7]">
      <div className="mx-auto flex w-full max-w-6xl flex-col px-5 py-7 sm:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs"
        >
          <Link
            href="/workspaces"
            className="inline-flex items-center gap-1.5 font-medium text-[#5E6C84] transition-colors hover:text-[#0052CC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Workspaces
          </Link>
          <span className="text-[#C1C7D0]">/</span>
          <span className="truncate font-semibold text-[#172B4D]">
            {currentWorkspace.name}
          </span>
          {mode === "settings" && (
            <>
              <span className="text-[#C1C7D0]">/</span>
              <span className="text-[#5E6C84]">Settings</span>
            </>
          )}
        </nav>

        {/* Jira Workspace Header Card */}
        <Card className="mt-3 overflow-hidden rounded-[4px] border-[#DFE1E6] bg-white shadow-[0_1px_1px_rgba(9,30,66,0.05)]">
          <div
            aria-hidden="true"
            className={cn(
              "h-[3px] w-full",
              isArchived ? "bg-[#97A0AF]" : "bg-[#0052CC]",
            )}
          />
          <CardHeader className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3.5">
                <span
                  className={cn(
                    "flex h-12 w-12 shrink-0 items-center justify-center rounded-[3px] border text-sm font-bold tracking-tight",
                    getMonogramStyle(
                      currentWorkspace.slug || currentWorkspace.id,
                    ),
                  )}
                >
                  {getInitials(currentWorkspace.name)}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold tracking-wider text-[#0052CC] uppercase">
                      {mode === "settings"
                        ? "Workspace settings"
                        : "Workspace overview"}
                    </span>
                    <Badge
                      variant="secondary"
                      className={cn(
                        "h-5 rounded-[3px] px-1.5 text-[10px] font-bold tracking-wide uppercase",
                        isArchived
                          ? "bg-[#EBECF0] text-[#5E6C84]"
                          : "bg-[#E3FCEF] text-[#006644]",
                      )}
                    >
                      {isArchived ? "Archived" : "Active"}
                    </Badge>
                  </div>

                  <h1 className="mt-1 truncate text-[24px] font-semibold tracking-tight text-[#172B4D]">
                    {currentWorkspace.name}
                  </h1>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#5E6C84]">
                    <button
                      type="button"
                      onClick={() => copyValue(currentWorkspace.slug, "slug")}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-[3px] border border-[#DFE1E6] bg-[#F4F5F7] px-2 py-0.5 font-mono text-[11px] text-[#42526E] hover:border-[#2684FF] hover:text-[#0052CC]"
                    >
                      {copiedField === "slug" ? (
                        <Check className="h-3 w-3 text-[#006644]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {currentWorkspace.slug}
                    </button>

                    <button
                      type="button"
                      onClick={() => copyValue(currentWorkspace.id, "id")}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-[3px] px-1.5 py-0.5 font-mono text-[11px] text-[#5E6C84] hover:bg-[#F4F5F7] hover:text-[#172B4D]"
                    >
                      <KeyRound className="h-3 w-3" />
                      {copiedField === "id" ? "ID copied" : "Copy ID"}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  render={
                    <Link href="/projects">
                      <FolderKanban className="h-3.5 w-3.5" />
                      Projects
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  }
                  className="h-8 gap-1.5 rounded-[3px] border-[#DFE1E6] bg-white text-[13px] font-medium text-[#42526E] hover:bg-[#F4F5F7]"
                />

                {mode === "overview" ? (
                  <Button
                    size="sm"
                    render={
                      <Link
                        href={`/workspaces/${currentWorkspace.id}/settings`}
                      >
                        <Settings2 className="h-3.5 w-3.5" />
                        Settings
                      </Link>
                    }
                    className="h-8 gap-1.5 rounded-[3px] bg-[#0052CC] text-[13px] font-semibold text-white hover:bg-[#0747A6]"
                  />
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      router.push(`/workspaces/${currentWorkspace.id}`)
                    }
                    className="h-8 gap-1.5 rounded-[3px] border-[#DFE1E6] bg-white text-[13px] font-medium text-[#42526E] hover:bg-[#F4F5F7]"
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    Overview
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Feedback Banners */}
        {mutationError ? (
          <Card
            role="alert"
            className="mt-4 rounded-[3px] border-[#FFBDAD] bg-[#FFEBE6] shadow-none"
          >
            <CardContent className="flex items-center gap-2.5 py-3 text-[13px] text-[#BF2600]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{mutationError}</span>
            </CardContent>
          </Card>
        ) : null}

        {successMessage ? (
          <Card
            role="status"
            className="mt-4 rounded-[3px] border-[#ABF5D1] bg-[#E3FCEF] shadow-none"
          >
            <CardContent className="flex items-center gap-2.5 py-3 text-[13px] text-[#006644]">
              <Check className="h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </CardContent>
          </Card>
        ) : null}

        {/* Mode Content */}
        {mode === "overview" ? (
          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,1fr)]">
            <Card className="rounded-[4px] border-[#DFE1E6] bg-white shadow-none">
              <CardHeader className="border-b border-[#EBECF0] px-5 py-4">
                <CardTitle className="text-[15px] font-semibold text-[#172B4D]">
                  Workspace details
                </CardTitle>
                <CardDescription className="text-xs text-[#5E6C84]">
                  Core identifiers and lifecycle metadata for this workspace.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5">
                <dl className="grid gap-4 sm:grid-cols-2">
                  <MetaField
                    label="Workspace name"
                    value={currentWorkspace.name}
                  />
                  <MetaField label="Slug" value={currentWorkspace.slug} mono />
                  <MetaField label="Status" value={currentWorkspace.status} />
                  <MetaField
                    label="Workspace ID"
                    value={currentWorkspace.id}
                    mono
                  />
                  <MetaField
                    label="Created"
                    value={formatDate(currentWorkspace.createdAt)}
                    icon={<Clock className="h-3.5 w-3.5 text-[#5E6C84]" />}
                  />
                  <MetaField
                    label="Updated"
                    value={formatDate(currentWorkspace.updatedAt)}
                    icon={<Clock className="h-3.5 w-3.5 text-[#5E6C84]" />}
                  />
                </dl>
              </CardContent>
            </Card>

            <Card className="rounded-[4px] border-[#DFE1E6] bg-white shadow-none">
              <CardHeader className="border-b border-[#EBECF0] px-5 py-4">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#0052CC]" />
                  <CardTitle className="text-[15px] font-semibold text-[#172B4D]">
                    People & access
                  </CardTitle>
                </div>
                <CardDescription className="text-xs text-[#5E6C84]">
                  Membership directory status
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 p-5">
                <p className="text-[13px] leading-6 text-[#42526E]">
                  Workspace roles and member lists are not returned by the
                  available workspace HTTP endpoints.
                </p>
                <div className="flex items-start gap-2 rounded-[3px] border border-[#FFE380] bg-[#FFFAE6] p-3 text-xs text-[#172B4D]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#974F0C]" />
                  <span>
                    Member management is unavailable until its backend
                    controller and API contract are exposed.
                  </span>
                </div>
              </CardContent>
            </Card>

            <div className="lg:col-span-2">
              <WorkspaceProjectScopeNotice />
            </div>
          </div>
        ) : (
          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
            <div className="space-y-5">
              {/* General */}
              <Card className="rounded-[4px] border-[#DFE1E6] bg-white shadow-none">
                <CardHeader className="border-b border-[#EBECF0] px-5 py-4">
                  <CardTitle className="text-[15px] font-semibold text-[#172B4D]">
                    General
                  </CardTitle>
                  <CardDescription className="text-xs text-[#5E6C84]">
                    Workspace owners and admins can rename active workspaces.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-5">
                  <form onSubmit={handleSave} className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <label
                          htmlFor="workspace-name-input"
                          className="font-semibold text-[#172B4D]"
                        >
                          Workspace name
                        </label>
                        <span className="font-mono text-[#5E6C84]">
                          {trimmedName.length}/120
                        </span>
                      </div>
                      <Input
                        id="workspace-name-input"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        minLength={2}
                        maxLength={120}
                        required
                        disabled={isArchived || isSaving}
                        className="mt-1.5 h-9 rounded-[3px] border-[#DFE1E6] bg-white text-[13px] text-[#172B4D] focus-visible:border-[#2684FF]"
                      />
                      {trimmedName.length > 0 && trimmedName.length < 2 && (
                        <p className="mt-1 text-xs text-[#BF2600]">
                          Workspace name must be at least 2 characters.
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="submit"
                        disabled={
                          isArchived || isSaving || !isNameValid || !isDirty
                        }
                        className="h-8 rounded-[3px] bg-[#0052CC] px-4 text-[13px] font-semibold text-white hover:bg-[#0747A6]"
                      >
                        {isSaving ? "Saving..." : "Save changes"}
                      </Button>
                      {isDirty && (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isSaving}
                          onClick={() => setName(currentWorkspace.name)}
                          className="h-8 rounded-[3px] border-[#DFE1E6] text-[13px] text-[#42526E]"
                        >
                          Reset
                        </Button>
                      )}
                    </div>
                  </form>
                </CardContent>
              </Card>

              {/* Archive / Danger Zone */}
              <Card className="rounded-[4px] border-[#FFBDAD] bg-white shadow-none">
                <CardHeader className="border-b border-[#FFEBE6] bg-[#FFF8F6] px-5 py-4">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-[#BF2600]" />
                    <CardTitle className="text-[15px] font-semibold text-[#BF2600]">
                      Danger zone · Archive workspace
                    </CardTitle>
                  </div>
                  <CardDescription className="text-xs text-[#5E6C84]">
                    Archiving is allowed for the workspace owner only. Changes
                    to archived workspaces are blocked by the backend.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-5">
                  {confirmArchive ? (
                    <div
                      role="alert"
                      className="rounded-[3px] border border-[#FFBDAD] bg-[#FFEBE6] p-4"
                    >
                      <p className="text-[13px] font-semibold text-[#BF2600]">
                        Archive “{currentWorkspace.name}”?
                      </p>
                      <p className="mt-1 text-xs leading-5 text-[#7A1C0A]">
                        This workspace will no longer be active. The API does
                        not expose a restore operation.
                      </p>
                      <div className="mt-3.5 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="destructive"
                          onClick={() => void handleArchive()}
                          disabled={isArchiving || isArchived}
                          className="h-8 gap-1.5 rounded-[3px] text-xs font-semibold"
                        >
                          <Archive className="h-3.5 w-3.5" />
                          {isArchiving ? "Archiving..." : "Confirm archive"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setConfirmArchive(false)}
                          disabled={isArchiving}
                          className="h-8 rounded-[3px] border-[#DFE1E6] bg-white text-xs text-[#42526E]"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => setConfirmArchive(true)}
                      disabled={isArchived}
                      className="h-8 gap-1.5 rounded-[3px] text-xs font-semibold"
                    >
                      <Archive className="h-3.5 w-3.5" />
                      {isArchived ? "Already archived" : "Archive workspace"}
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Members side card */}
            <Card className="h-fit rounded-[4px] border-[#DFE1E6] bg-white shadow-none">
              <CardHeader className="border-b border-[#EBECF0] px-5 py-4">
                <CardTitle className="text-[15px] font-semibold text-[#172B4D]">
                  Members
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 p-5">
                <p className="text-[13px] leading-6 text-[#42526E]">
                  Member use cases and DTOs exist in backend source, but no
                  workspace-member HTTP routes are registered. The frontend
                  cannot safely list, invite, change, or remove members.
                </p>
                <Separator className="bg-[#EBECF0]" />
                <div className="space-y-1.5 text-xs text-[#5E6C84]">
                  <div className="flex items-center justify-between">
                    <span>Slug</span>
                    <span className="font-mono text-[#172B4D]">
                      {currentWorkspace.slug}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>State</span>
                    <span className="font-semibold text-[#172B4D]">
                      {currentWorkspace.status}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

function MetaField({
  label,
  value,
  mono,
  icon,
}: {
  label: string;
  value: string;
  mono?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-[3px] border border-[#EBECF0] bg-[#FAFBFC] px-3.5 py-2.5">
      <dt className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#5E6C84] uppercase">
        {icon}
        {label}
      </dt>
      <dd
        className={cn(
          "mt-1 truncate text-[13px] font-medium text-[#172B4D]",
          mono && "font-mono text-xs",
        )}
      >
        {value}
      </dd>
    </div>
  );
}
