"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Upload, X, Check, FolderKanban } from "lucide-react";
import type { CreateProjectInput } from "@/domain/repositories/project.repository";
import { container } from "@/infrastructure/config/container";
import { safeApiErrorMessage } from "@/infrastructure/http/safe-api-error-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface WorkspaceItem {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  status: "ACTIVE" | "ARCHIVED" | (string & {});
  createdAt: string;
  updatedAt: string;
}

interface WorkspaceListPayload {
  items: WorkspaceItem[];
  total: number;
}

interface LeadCandidate {
  id: string;
  name: string;
  avatarUrl?: string;
  subtitle?: string;
}

export interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (projectName: string) => void;
  suggestKey: (name: string) => string;
}

const TEMPLATE_PRESETS: Array<{
  key: NonNullable<CreateProjectInput["templateKey"]>;
  type: NonNullable<CreateProjectInput["projectTypeKey"]>;
  title: string;
  subtitle: string;
}> = [
  {
    key: "SCRUM",
    type: "SOFTWARE",
    title: "Scrum",
    subtitle: "Sprints, backlog, and velocity tracking",
  },
  {
    key: "KANBAN",
    type: "SOFTWARE",
    title: "Kanban",
    subtitle: "Continuous flow with WIP columns",
  },
  {
    key: "BASIC",
    type: "BUSINESS",
    title: "Project management",
    subtitle: "Lightweight tracking for business teams",
  },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function slugifyKey(key: string): string {
  return key
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function buildGeneratedProjectUrl(
  workspace: WorkspaceItem | null,
  projectKey: string,
): string {
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "";
  const wsSegment = workspace?.slug || workspace?.id || "workspace";
  const projSegment = slugifyKey(projectKey) || "project";
  return `${origin}/w/${wsSegment}/projects/${projSegment}`;
}

export function CreateProjectModal({
  open,
  onClose,
  onCreated,
  suggestKey,
}: CreateProjectModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const workspaceMenuRef = useRef<HTMLDivElement | null>(null);

  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>([]);
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);

  const [assignees, setAssignees] = useState<LeadCandidate[]>([]);
  const [currentUserLead, setCurrentUserLead] = useState<LeadCandidate | null>(
    null,
  );

  const [workspaceId, setWorkspaceId] = useState("");
  const [projectName, setProjectName] = useState("");
  const [projectKey, setProjectKey] = useState("");
  const [keyTouched, setKeyTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [projectTypeKey, setProjectTypeKey] =
    useState<NonNullable<CreateProjectInput["projectTypeKey"]>>("SOFTWARE");
  const [style, setStyle] =
    useState<NonNullable<CreateProjectInput["style"]>>("TEAM_MANAGED");
  const [templateKey, setTemplateKey] =
    useState<NonNullable<CreateProjectInput["templateKey"]>>("SCRUM");
  const [accessLevel, setAccessLevel] =
    useState<NonNullable<CreateProjectInput["accessLevel"]>>("OPEN");
  const [defaultAssignee, setDefaultAssignee] =
    useState<NonNullable<CreateProjectInput["defaultAssignee"]>>(
      "PROJECT_LEAD",
    );
  const [leadId, setLeadId] = useState("");

  // Avatar upload: lưu data URL / preview để gửi avatarUrl khi submit
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarFileName, setAvatarFileName] = useState("");
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    let active = true;
    setLoadingWorkspaces(true);
    setWorkspaceError(null);
    setWorkspaceMenuOpen(false);
    setCreateError(null);
    setAvatarError(null);
    setShowAdvanced(false);

    setProjectName("");
    setProjectKey("");
    setKeyTouched(false);
    setDescription("");
    setProjectTypeKey("SOFTWARE");
    setStyle("TEAM_MANAGED");
    setTemplateKey("SCRUM");
    setAccessLevel("OPEN");
    setDefaultAssignee("PROJECT_LEAD");
    setLeadId("");
    setAvatarUrl("");
    setAvatarFileName("");

    void Promise.allSettled([
      container.useCases.listWorkspaces.execute({ offset: 0, limit: 50 }),
      container.useCases.listAssignees.execute(),
      container.useCases.getCurrentUser.execute(),
    ])
      .then(([wsResult, assigneesResult, meResult]) => {
        if (!active) return;

        let meCandidate: LeadCandidate | null = null;
        if (meResult.status === "fulfilled" && meResult.value) {
          const me = meResult.value as {
            id?: string;
            name?: string;
            displayName?: string;
            email?: string;
            avatarUrl?: string;
          };
          if (me.id) {
            meCandidate = {
              id: me.id,
              name: me.displayName || me.name || me.email || me.id,
              avatarUrl: me.avatarUrl,
              subtitle: "Current user",
            };
            setCurrentUserLead(meCandidate);
          }
        }

        if (assigneesResult.status === "fulfilled") {
          const rawUsers = Array.isArray(assigneesResult.value)
            ? assigneesResult.value
            : ((
                assigneesResult.value as {
                  items?: Array<{
                    id?: string;
                    name?: string;
                    displayName?: string;
                    email?: string;
                    avatarUrl?: string;
                  }>;
                }
              ).items ?? []);

          const mappedUsers: LeadCandidate[] = rawUsers
            .filter((u): u is NonNullable<typeof u> & { id: string } =>
              Boolean(u?.id),
            )
            .map((u) => ({
              id: u.id,
              name: u.displayName || u.name || u.email || u.id,
              avatarUrl: u.avatarUrl,
              subtitle: u.email,
            }));

          setAssignees(mappedUsers);
        }

        if (wsResult.status === "fulfilled") {
          const payload = wsResult.value as
            | WorkspaceListPayload
            | WorkspaceItem[];
          const rawItems = Array.isArray(payload)
            ? payload
            : (payload.items ?? []);
          const activeItems = rawItems.filter(
            (item) => item.status === "ACTIVE",
          );
          const list = activeItems.length > 0 ? activeItems : rawItems;

          setWorkspaces(list);
          const initial = list[0];
          if (initial) {
            setWorkspaceId(initial.id);
            setLeadId(meCandidate?.id ?? initial.ownerId ?? "");
          } else {
            setWorkspaceId("");
            setLeadId(meCandidate?.id ?? "");
          }
        } else {
          setWorkspaceError(
            safeApiErrorMessage(wsResult.reason, "Could not load workspaces."),
          );
        }
      })
      .finally(() => {
        if (active) setLoadingWorkspaces(false);
      });

    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!workspaceMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        workspaceMenuRef.current &&
        !workspaceMenuRef.current.contains(e.target as Node)
      ) {
        setWorkspaceMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [workspaceMenuOpen]);

  const selectedWorkspace = useMemo(
    () => workspaces.find((w) => w.id === workspaceId) ?? null,
    [workspaces, workspaceId],
  );

  const leadOptions = useMemo<LeadCandidate[]>(() => {
    const map = new Map<string, LeadCandidate>();

    for (const user of assignees) {
      map.set(user.id, user);
    }

    if (currentUserLead) {
      map.set(currentUserLead.id, {
        ...map.get(currentUserLead.id),
        ...currentUserLead,
      });
    }

    if (selectedWorkspace?.ownerId && !map.has(selectedWorkspace.ownerId)) {
      const ownerLabel = selectedWorkspace.name.replace(/'s Workspace$/i, "");
      map.set(selectedWorkspace.ownerId, {
        id: selectedWorkspace.ownerId,
        name: ownerLabel || "Workspace owner",
        subtitle: "Workspace owner",
      });
    }

    return Array.from(map.values());
  }, [assignees, currentUserLead, selectedWorkspace]);

  const selectedLead = useMemo(
    () => leadOptions.find((item) => item.id === leadId) ?? null,
    [leadOptions, leadId],
  );

  if (!open) return null;

  const handleSelectWorkspace = (item: WorkspaceItem) => {
    const prevOwnerId = selectedWorkspace?.ownerId ?? "";
    setWorkspaceId(item.id);
    setLeadId((prev) => {
      if (!prev || prev === prevOwnerId) {
        return currentUserLead?.id ?? item.ownerId ?? "";
      }
      return prev;
    });
    setWorkspaceMenuOpen(false);
  };

  const handleNameChange = (value: string) => {
    setProjectName(value);
    if (!keyTouched) {
      setProjectKey(suggestKey(value));
    }
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAvatarError(null);
    if (!file.type.startsWith("image/")) {
      setAvatarError("Please select an image file (PNG, JPG, WebP).");
      return;
    }
    const maxBytes = 2 * 1024 * 1024;
    if (file.size > maxBytes) {
      setAvatarError("Avatar image must be 2 MB or smaller.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
        setAvatarFileName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedWorkspaceId = workspaceId.trim();
    const trimmedName = projectName.trim();
    const trimmedKey = projectKey.trim().toUpperCase();

    if (!trimmedWorkspaceId) {
      setCreateError("Workspace is required.");
      return;
    }
    if (!trimmedName) {
      setCreateError("Project name is required.");
      return;
    }
    if (!/^[A-Z][A-Z0-9]{1,19}$/.test(trimmedKey)) {
      setCreateError(
        "Project key must be 2–20 uppercase alphanumeric characters.",
      );
      return;
    }

    const generatedUrl = buildGeneratedProjectUrl(
      selectedWorkspace,
      trimmedKey,
    );

    const dto: CreateProjectInput = {
      workspaceId: trimmedWorkspaceId,
      key: trimmedKey,
      name: trimmedName,
      description: description.trim() || undefined,
      projectTypeKey,
      style,
      templateKey,
      accessLevel,
      defaultAssignee,
      leadId: leadId.trim() || selectedWorkspace?.ownerId || undefined,
      url: generatedUrl,
      avatarUrl: avatarUrl || undefined,
    };

    setCreating(true);
    setCreateError(null);

    try {
      const created = await container.useCases.createProject.execute(dto);
      onCreated?.(created?.name ?? dto.name);
      onClose();
    } catch (error: unknown) {
      setCreateError(safeApiErrorMessage(error, "Could not create project."));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-project-title"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-[8px] border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="create-project-title"
              className="text-lg font-semibold text-slate-900"
            >
              Create project
            </h2>
            <p className="text-xs text-slate-500">
              Add details and choose a template to start tracking work.
            </p>
          </div>
          <button
            type="button"
            onClick={() => !creating && onClose()}
            aria-label="Close modal"
            className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
          {/* Workspace * trigger */}
          <div ref={workspaceMenuRef} className="relative">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Workspace <span className="text-red-600">*</span>
            </label>

            {loadingWorkspaces ? (
              <div className="h-10 animate-pulse rounded-[4px] border border-slate-200 bg-slate-100" />
            ) : workspaces.length > 0 ? (
              <>
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => setWorkspaceMenuOpen((o) => !o)}
                  className="flex h-10 w-full items-center justify-between rounded-[4px] border border-slate-300 bg-white px-3 text-left text-sm text-slate-900 hover:border-slate-400 focus:border-[#2684FF] focus:outline-none"
                >
                  <span className="truncate font-medium">
                    {selectedWorkspace?.name ?? "Select workspace"}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                </button>

                {workspaceMenuOpen && (
                  <div className="absolute z-20 mt-1 w-full rounded-[6px] border border-slate-200 bg-white py-1 shadow-lg">
                    {workspaces.map((ws) => {
                      const active = ws.id === workspaceId;
                      return (
                        <button
                          key={ws.id}
                          type="button"
                          onClick={() => handleSelectWorkspace(ws)}
                          className={cn(
                            "flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50",
                            active &&
                              "bg-[#E9F2FF]/60 font-medium text-[#0052CC]",
                          )}
                        >
                          <span className="truncate">{ws.name}</span>
                          {active && <Check className="h-4 w-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <Input
                value={workspaceId}
                onChange={(e) => setWorkspaceId(e.target.value)}
                placeholder="Workspace ID"
                required
                disabled={creating}
              />
            )}

            {workspaceError && (
              <p className="mt-1 text-xs text-amber-700">{workspaceError}</p>
            )}
          </div>

          {/* Template cards (Jira-style) */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">
              Template
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {TEMPLATE_PRESETS.map((preset) => {
                const selected = templateKey === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    disabled={creating}
                    onClick={() => {
                      setTemplateKey(preset.key);
                      setProjectTypeKey(preset.type);
                    }}
                    className={cn(
                      "rounded-[6px] border p-3 text-left transition-all",
                      selected
                        ? "border-[#0052CC] bg-[#E9F2FF]/60 ring-1 ring-[#0052CC]"
                        : "border-slate-200 bg-white hover:border-slate-300",
                    )}
                  >
                    <p className="text-xs font-semibold text-slate-900">
                      {preset.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                      {preset.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Avatar upload + Name + Key */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex shrink-0 flex-col items-center gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarFileChange}
                className="hidden"
                disabled={creating}
              />
              <button
                type="button"
                disabled={creating}
                onClick={() => fileInputRef.current?.click()}
                className="group relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-[8px] border border-dashed border-slate-300 bg-slate-50 hover:border-[#0052CC]"
                title="Upload project avatar"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Project avatar preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <FolderKanban className="h-6 w-6 text-[#0052CC]" />
                )}
              </button>
              <button
                type="button"
                disabled={creating}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0052CC] hover:underline"
              >
                <Upload className="h-3 w-3" />
                {avatarUrl ? "Change" : "Upload"}
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => {
                    setAvatarUrl("");
                    setAvatarFileName("");
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="text-[11px] text-slate-500 hover:text-red-600"
                >
                  Remove
                </button>
              )}
            </div>

            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Name <span className="text-red-600">*</span>
                </label>
                <Input
                  value={projectName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Core Platform"
                  required
                  disabled={creating}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Key <span className="text-red-600">*</span>
                </label>
                <Input
                  value={projectKey}
                  onChange={(e) => {
                    setKeyTouched(true);
                    setProjectKey(e.target.value.toUpperCase());
                  }}
                  placeholder="CORE"
                  maxLength={20}
                  required
                  disabled={creating}
                />
              </div>

              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional summary..."
                  disabled={creating}
                  className="w-full rounded-[4px] border border-slate-300 bg-white p-2.5 text-sm text-slate-900 focus:border-[#2684FF] focus:outline-none"
                />
                {avatarFileName && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Avatar file: {avatarFileName}
                  </p>
                )}
                {avatarError && (
                  <p className="mt-1 text-[11px] text-red-600">{avatarError}</p>
                )}
              </div>
            </div>
          </div>

          {/* Advanced settings (shadcn Select) */}
          <div className="rounded-[6px] border border-slate-200 bg-slate-50/70 p-3">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-semibold text-slate-700"
            >
              <span>Project settings (type, style, access, lead)</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform",
                  showAdvanced && "rotate-180",
                )}
              />
            </button>

            {showAdvanced && (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Project type
                  </label>
                  <Select
                    value={projectTypeKey}
                    onValueChange={(value) =>
                      setProjectTypeKey(
                        value as NonNullable<
                          CreateProjectInput["projectTypeKey"]
                        >,
                      )
                    }
                    disabled={creating}
                  >
                    <SelectTrigger className="h-9 w-full rounded-[4px] border-slate-300 bg-white text-xs">
                      <SelectValue placeholder="Select project type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SOFTWARE">SOFTWARE</SelectItem>
                      <SelectItem value="BUSINESS">BUSINESS</SelectItem>
                      <SelectItem value="SERVICE_DESK">SERVICE_DESK</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Style
                  </label>
                  <Select
                    value={style}
                    onValueChange={(value) =>
                      setStyle(
                        value as NonNullable<CreateProjectInput["style"]>,
                      )
                    }
                    disabled={creating}
                  >
                    <SelectTrigger className="h-9 w-full rounded-[4px] border-slate-300 bg-white text-xs">
                      <SelectValue placeholder="Select style" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TEAM_MANAGED">TEAM_MANAGED</SelectItem>
                      <SelectItem value="COMPANY_MANAGED">
                        COMPANY_MANAGED
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Access level
                  </label>
                  <Select
                    value={accessLevel}
                    onValueChange={(value) =>
                      setAccessLevel(
                        value as NonNullable<CreateProjectInput["accessLevel"]>,
                      )
                    }
                    disabled={creating}
                  >
                    <SelectTrigger className="h-9 w-full rounded-[4px] border-slate-300 bg-white text-xs">
                      <SelectValue placeholder="Select access level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OPEN">OPEN</SelectItem>
                      <SelectItem value="PRIVATE">PRIVATE</SelectItem>
                      <SelectItem value="RESTRICTED">RESTRICTED</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Default assignee
                  </label>
                  <Select
                    value={defaultAssignee}
                    onValueChange={(value) =>
                      setDefaultAssignee(
                        value as NonNullable<
                          CreateProjectInput["defaultAssignee"]
                        >,
                      )
                    }
                    disabled={creating}
                  >
                    <SelectTrigger className="h-9 w-full rounded-[4px] border-slate-300 bg-white text-xs">
                      <SelectValue placeholder="Select default assignee" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PROJECT_LEAD">PROJECT_LEAD</SelectItem>
                      <SelectItem value="UNASSIGNED">UNASSIGNED</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Project lead
                  </label>
                  <Select
                    value={leadId}
                    onValueChange={setLeadId}
                    disabled={creating || leadOptions.length === 0}
                  >
                    <SelectTrigger className="h-9 w-full rounded-[4px] border-slate-300 bg-white text-xs">
                      <SelectValue placeholder="Select project lead">
                        {selectedLead ? (
                          <span className="flex items-center gap-2 truncate">
                            <Avatar className="h-5 w-5">
                              {selectedLead.avatarUrl && (
                                <AvatarImage
                                  src={selectedLead.avatarUrl}
                                  alt={selectedLead.name}
                                />
                              )}
                              <AvatarFallback className="bg-[#172B4D] text-[9px] font-semibold text-white">
                                {getInitials(selectedLead.name)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="truncate">
                              {selectedLead.name}
                            </span>
                          </span>
                        ) : null}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {leadOptions.map((person) => (
                        <SelectItem key={person.id} value={person.id}>
                          <span className="flex items-center gap-2">
                            <Avatar className="h-5 w-5">
                              {person.avatarUrl && (
                                <AvatarImage
                                  src={person.avatarUrl}
                                  alt={person.name}
                                />
                              )}
                              <AvatarFallback className="bg-[#172B4D] text-[9px] font-semibold text-white">
                                {getInitials(person.name)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="flex flex-col text-left leading-tight">
                              <span className="text-xs font-medium text-slate-900">
                                {person.name}
                              </span>
                              {person.subtitle && (
                                <span className="text-[10px] text-slate-500">
                                  {person.subtitle}
                                </span>
                              )}
                            </span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>

          {createError && (
            <p
              role="alert"
              className="rounded-[4px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {createError}
            </p>
          )}

          {/* Footer */}
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={creating}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={creating || loadingWorkspaces}
              className="bg-[#0052CC] text-white hover:bg-[#0747A6]"
            >
              {creating ? "Creating..." : "Create project"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
