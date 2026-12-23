"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  CalendarSync,
  Check,
  CheckCircle2,
  Columns3,
  Copy,
  FolderKanban,
  GitBranch,
  KeyRound,
  RefreshCw,
  RotateCcw,
  Save,
  Settings2,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { container } from "@/infrastructure/config/container";
import { ApiError } from "@/infrastructure/http/http-client";

type SettingsSection = "details" | "board" | "integrations" | "danger";

interface ProjectRecord {
  id: string;
  key: string;
  name: string;
  description?: string | null;
  projectTypeKey?: string | null;
  status?: string | null;
  workspaceId?: string | null;
  leadId?: string | null;
}

interface BoardColumnConfig {
  id: string;
  name: string;
  category: "TO_DO" | "IN_PROGRESS" | "DONE";
  wipLimit?: number | null;
}

interface ProjectFormState {
  name: string;
  key: string;
  description: string;
  projectTypeKey: string;
  syncGitHubPrs: boolean;
  syncCalendarEvents: boolean;
  ssoRequired: boolean;
}

const DEFAULT_COLUMNS: BoardColumnConfig[] = [
  { id: "col-todo", name: "TO DO", category: "TO_DO", wipLimit: null },
  {
    id: "col-progress",
    name: "IN PROGRESS",
    category: "IN_PROGRESS",
    wipLimit: 5,
  },
  { id: "col-done", name: "DONE", category: "DONE", wipLimit: null },
];

const NAV_ITEMS: ReadonlyArray<{
  id: SettingsSection;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  danger?: boolean;
}> = [
  {
    id: "details",
    label: "Details",
    hint: "Key, name, summary",
    icon: FolderKanban,
  },
  {
    id: "board",
    label: "Board & columns",
    hint: "Workflow & WIP limits",
    icon: Columns3,
  },
  {
    id: "integrations",
    label: "Integrations",
    hint: "Git, Calendar & SSO",
    icon: GitBranch,
  },
  {
    id: "danger",
    label: "Danger zone",
    hint: "Archive or delete",
    icon: ShieldAlert,
    danger: true,
  },
];

const KEY_BADGE_CLASSES = [
  "bg-[#0052CC]",
  "bg-[#403294]",
  "bg-[#006644]",
  "bg-[#006C75]",
] as const;

function getKeyBadgeClass(key: string): string {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % KEY_BADGE_CLASSES.length;
  }
  return KEY_BADGE_CLASSES[Math.abs(hash) % KEY_BADGE_CLASSES.length];
}

export default function ProjectSettingsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const projectId = params?.id ?? "";

  const [section, setSection] = useState<SettingsSection>("details");
  const [project, setProject] = useState<ProjectRecord | null>(null);
  const [form, setForm] = useState<ProjectFormState>({
    name: "",
    key: "",
    description: "",
    projectTypeKey: "software",
    syncGitHubPrs: true,
    syncCalendarEvents: false,
    ssoRequired: false,
  });
  const [snapshot, setSnapshot] = useState<ProjectFormState | null>(null);

  const [columns, setColumns] = useState<BoardColumnConfig[]>(DEFAULT_COLUMNS);
  const [newColumnName, setNewColumnName] = useState("");
  const [newColumnCategory, setNewColumnCategory] =
    useState<BoardColumnConfig["category"]>("TO_DO");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState<"key" | "id" | null>(null);

  const loadProject = useCallback(async () => {
    if (!projectId) return;
    setIsLoading(true);
    setError(null);

    try {
      const data = await container.httpClient.get<ProjectRecord>(
        `/projects/${encodeURIComponent(projectId)}`,
      );
      setProject(data);
      const nextForm: ProjectFormState = {
        name: data.name ?? "",
        key: data.key ?? "",
        description: data.description ?? "",
        projectTypeKey: data.projectTypeKey ?? "software",
        syncGitHubPrs: true,
        syncCalendarEvents: false,
        ssoRequired: false,
      };
      setForm(nextForm);
      setSnapshot(nextForm);

      try {
        const colsRes = await container.httpClient.get<{
          items?: BoardColumnConfig[];
          columns?: BoardColumnConfig[];
        }>(`/projects/${encodeURIComponent(projectId)}/board/columns`);
        const remoteCols = colsRes.items ?? colsRes.columns;
        if (Array.isArray(remoteCols) && remoteCols.length > 0) {
          setColumns(remoteCols);
        }
      } catch {
        // Giữ cấu hình mặc định nếu endpoint cột chưa sẵn sàng
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setError("Project was not found or you no longer have access.");
      } else {
        setError("Could not load project settings. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  const isDirty = useMemo(() => {
    if (!snapshot) return false;
    return JSON.stringify(form) !== JSON.stringify(snapshot);
  }, [form, snapshot]);

  const isValid =
    form.name.trim().length >= 2 &&
    form.name.trim().length <= 120 &&
    /^[A-Z][A-Z0-9_]{1,15}$/.test(form.key.trim().toUpperCase());

  const copyText = (value: string, field: "key" | "id") => {
    if (!value || typeof navigator === "undefined") return;
    void navigator.clipboard?.writeText(value);
    setCopied(field);
    window.setTimeout(() => {
      setCopied((prev) => (prev === field ? null : prev));
    }, 1800);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !isValid || isSaving) return;

    setIsSaving(true);
    setError(null);
    setStatusMessage(null);

    try {
      const payload = {
        name: form.name.trim(),
        key: form.key.trim().toUpperCase(),
        description: form.description.trim() || null,
        projectTypeKey: form.projectTypeKey,
      };

      const updated = await container.httpClient.patch<ProjectRecord>(
        `/projects/${encodeURIComponent(projectId)}`,
        payload,
      );

      setProject((prev) => ({ ...(prev ?? {}), ...updated }));
      const nextSnapshot: ProjectFormState = {
        ...form,
        name: updated.name ?? payload.name,
        key: updated.key ?? payload.key,
        description: updated.description ?? payload.description ?? "",
      };
      setForm(nextSnapshot);
      setSnapshot(nextSnapshot);
      setStatusMessage("Project settings saved.");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to save project settings.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    if (!snapshot) return;
    setForm(snapshot);
    setStatusMessage(null);
    setError(null);
  };

  const handleAddColumn = () => {
    const trimmed = newColumnName.trim().toUpperCase();
    if (!trimmed) return;
    setColumns((prev) => [
      ...prev,
      {
        id: `col-${Date.now()}`,
        name: trimmed,
        category: newColumnCategory,
        wipLimit: null,
      },
    ]);
    setNewColumnName("");
    setStatusMessage(`Added column "${trimmed}" (local preview).`);
  };

  const handleRemoveColumn = (id: string) => {
    setColumns((prev) => prev.filter((c) => c.id !== id));
  };

  const handleUpdateWip = (id: string, raw: string) => {
    const parsed = raw.trim() === "" ? null : Math.max(1, Number(raw) || 1);
    setColumns((prev) =>
      prev.map((c) => (c.id === id ? { ...c, wipLimit: parsed } : c)),
    );
  };

  const handleDeleteProject = async () => {
    if (!projectId || !project || isDeleting) return;
    if (confirmDeleteKey.trim().toUpperCase() !== project.key.toUpperCase()) {
      return;
    }

    setIsDeleting(true);
    setError(null);
    try {
      await container.httpClient.delete(
        `/projects/${encodeURIComponent(projectId)}`,
      );
      router.push("/projects");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not delete this project.",
      );
      setIsDeleting(false);
    }
  };

  const currentKey = (project?.key || form.key || "PRJ").toUpperCase();
  const badgeColor = getKeyBadgeClass(currentKey);

  return (
    <div className="flex-1 overflow-y-auto bg-[#F4F5F7]">
      <div className="mx-auto max-w-6xl px-6 py-6">
        {/* Top Breadcrumb */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <nav className="flex items-center gap-2 text-xs">
            <Link
              href={`/projects/${projectId}/board`}
              className="inline-flex items-center gap-1.5 font-medium text-[#5E6C84] hover:text-[#0052CC]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to board
            </Link>
            <span className="text-[#C1C7D0]">/</span>
            <span className="font-semibold text-[#172B4D]">
              Project settings
            </span>
          </nav>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadProject()}
            disabled={isLoading || isSaving}
            className="h-8 gap-1.5 rounded-[3px] border-[#DFE1E6] bg-white text-xs font-medium text-[#42526E] hover:bg-[#EBECF0]"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", isLoading && "animate-spin")}
            />
            Reload
          </Button>
        </div>

        {/* Jira Project Header */}
        <Card className="overflow-hidden rounded-[4px] border-[#DFE1E6] bg-white shadow-[0_1px_1px_rgba(9,30,66,0.06)]">
          <div
            aria-hidden="true"
            className={cn("h-[3px] w-full", badgeColor)}
          />
          <CardHeader className="px-6 py-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <Avatar className="h-12 w-12 rounded-[3px] border border-[#DFE1E6]">
                  <AvatarFallback
                    className={cn(
                      "rounded-[3px] text-xs font-bold text-white",
                      badgeColor,
                    )}
                  >
                    {currentKey.slice(0, 3)}
                  </AvatarFallback>
                </Avatar>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold tracking-wider text-[#0052CC] uppercase">
                      Project settings
                    </span>
                    <Badge
                      variant="secondary"
                      className={cn(
                        "h-5 rounded-[3px] px-1.5 text-[10px] font-bold uppercase",
                        isDirty
                          ? "bg-[#FFF0B3] text-[#974F0C]"
                          : "bg-[#E3FCEF] text-[#006644]",
                      )}
                    >
                      {isDirty ? "Unsaved changes" : "Synced"}
                    </Badge>
                  </div>

                  <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-[#172B4D]">
                    {isLoading
                      ? "Loading project..."
                      : project?.name || form.name || "Project"}
                  </h1>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#5E6C84]">
                    <button
                      type="button"
                      onClick={() => copyText(currentKey, "key")}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-[3px] border border-[#DFE1E6] bg-[#F4F5F7] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#42526E] hover:border-[#2684FF] hover:text-[#0052CC]"
                    >
                      {copied === "key" ? (
                        <Check className="h-3 w-3 text-[#006644]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {currentKey}
                    </button>
                    {projectId && (
                      <button
                        type="button"
                        onClick={() => copyText(projectId, "id")}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-[3px] px-1.5 py-0.5 font-mono text-[11px] text-[#5E6C84] hover:bg-[#F4F5F7] hover:text-[#172B4D]"
                      >
                        <KeyRound className="h-3 w-3" />
                        {copied === "id" ? "ID copied" : "Copy ID"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  render={
                    <Link href={`/projects/${projectId}/issues`}>Issues</Link>
                  }
                  className="h-8 rounded-[3px] border-[#DFE1E6] bg-white text-xs font-medium text-[#42526E] hover:bg-[#F4F5F7]"
                />
                <Button
                  size="sm"
                  render={
                    <Link href={`/projects/${projectId}/board`}>
                      <Settings2 className="h-3.5 w-3.5" />
                      Open Board
                    </Link>
                  }
                  className="h-8 gap-1.5 rounded-[3px] bg-[#0052CC] text-xs font-semibold text-white hover:bg-[#0747A6]"
                />
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Feedback */}
        {error && (
          <Card
            role="alert"
            className="mt-4 rounded-[3px] border-[#FFBDAD] bg-[#FFEBE6] shadow-none"
          >
            <CardContent className="flex items-center gap-2.5 py-3 text-[13px] text-[#BF2600]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </CardContent>
          </Card>
        )}

        {statusMessage && (
          <Card
            role="status"
            className="mt-4 rounded-[3px] border-[#ABF5D1] bg-[#E3FCEF] shadow-none"
          >
            <CardContent className="flex items-center gap-2.5 py-3 text-[13px] text-[#006644]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMessage}</span>
            </CardContent>
          </Card>
        )}

        {/* Jira Left-Rail + Content */}
        <div className="mt-5 grid gap-5 lg:grid-cols-[232px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-5 lg:self-start">
            <Card className="overflow-hidden rounded-[4px] border-[#DFE1E6] bg-white p-1.5 shadow-none">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-2.5 rounded-[3px] border-l-2 px-3 py-2 text-left transition-colors",
                      active
                        ? item.danger
                          ? "border-[#BF2600] bg-[#FFEBE6]/70 text-[#BF2600]"
                          : "border-[#0052CC] bg-[#DEEBFF]/70 text-[#0052CC]"
                        : item.danger
                          ? "border-transparent text-[#BF2600]/80 hover:bg-[#FFEBE6]/40"
                          : "border-transparent text-[#42526E] hover:bg-[#F4F5F7] hover:text-[#172B4D]",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold leading-tight">
                        {item.label}
                      </div>
                      <div className="truncate text-[10px] text-[#5E6C84]">
                        {item.hint}
                      </div>
                    </div>
                  </button>
                );
              })}
            </Card>
          </aside>

          <div className="space-y-4">
            {section === "details" && (
              <form onSubmit={handleSave} className="space-y-4">
                <Card className="rounded-[4px] border-[#DFE1E6] bg-white shadow-none">
                  <CardHeader className="border-b border-[#EBECF0] px-5 py-3.5">
                    <CardTitle className="text-[15px] font-semibold text-[#172B4D]">
                      Project details
                    </CardTitle>
                    <CardDescription className="text-xs text-[#5E6C84]">
                      Update the project name, key prefix, template type, and
                      summary.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 p-5">
                    <div className="grid gap-4 md:grid-cols-[minmax(0,1.6fr)_minmax(150px,1fr)]">
                      <div>
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <label
                            htmlFor="proj-name"
                            className="font-semibold text-[#172B4D]"
                          >
                            Name
                          </label>
                          <span className="font-mono text-[10px] text-[#5E6C84]">
                            {form.name.trim().length}/120
                          </span>
                        </div>
                        <Input
                          id="proj-name"
                          value={form.name}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, name: e.target.value }))
                          }
                          disabled={isLoading || isSaving}
                          className="h-9 rounded-[3px] border-[#DFE1E6] bg-white text-[13px] focus-visible:border-[#2684FF]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="proj-key"
                          className="mb-1.5 block text-xs font-semibold text-[#172B4D]"
                        >
                          Key
                        </label>
                        <Input
                          id="proj-key"
                          value={form.key}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              key: e.target.value.toUpperCase(),
                            }))
                          }
                          disabled={isLoading || isSaving}
                          className="h-9 rounded-[3px] border-[#DFE1E6] bg-white font-mono text-[13px] uppercase focus-visible:border-[#2684FF]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="proj-type"
                        className="mb-1.5 block text-xs font-semibold text-[#172B4D]"
                      >
                        Project template
                      </label>
                      <select
                        id="proj-type"
                        value={form.projectTypeKey}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            projectTypeKey: e.target.value,
                          }))
                        }
                        disabled={isLoading || isSaving}
                        className="h-9 w-full max-w-xs rounded-[3px] border border-[#DFE1E6] bg-white px-3 text-[13px] text-[#172B4D] focus:border-[#2684FF] focus:outline-none"
                      >
                        <option value="software">
                          Software (Scrum / Kanban)
                        </option>
                        <option value="service_desk">Service Management</option>
                        <option value="business">Work Management</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="proj-desc"
                        className="mb-1.5 block text-xs font-semibold text-[#172B4D]"
                      >
                        Description
                      </label>
                      <textarea
                        id="proj-desc"
                        rows={4}
                        value={form.description}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            description: e.target.value,
                          }))
                        }
                        disabled={isLoading || isSaving}
                        placeholder="Describe scope, release cadence, or team conventions..."
                        className="w-full rounded-[3px] border border-[#DFE1E6] bg-white p-3 text-[13px] text-[#172B4D] focus:border-[#2684FF] focus:outline-none"
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card className="sticky bottom-3 z-10 rounded-[4px] border-[#DFE1E6] bg-white/95 shadow-sm backdrop-blur">
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                    <p className="text-xs text-[#5E6C84]">
                      {!isValid
                        ? "Name must be 2–120 chars and key matches [A-Z][A-Z0-9_]{1,15}."
                        : isDirty
                          ? "You have unsaved project changes."
                          : "All project settings are up to date."}
                    </p>
                    <div className="flex items-center gap-2">
                      {isDirty && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleDiscard}
                          disabled={isSaving}
                          className="h-8 gap-1.5 rounded-[3px] border-[#DFE1E6] text-xs text-[#42526E]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Discard
                        </Button>
                      )}
                      <Button
                        type="submit"
                        size="sm"
                        disabled={!isDirty || !isValid || isSaving || isLoading}
                        className="h-8 gap-1.5 rounded-[3px] bg-[#0052CC] px-4 text-xs font-semibold text-white hover:bg-[#0747A6]"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {isSaving ? "Saving..." : "Save changes"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </form>
            )}

            {section === "board" && (
              <Card className="rounded-[4px] border-[#DFE1E6] bg-white shadow-none">
                <CardHeader className="border-b border-[#EBECF0] px-5 py-3.5">
                  <CardTitle className="text-[15px] font-semibold text-[#172B4D]">
                    Board columns & WIP limits
                  </CardTitle>
                  <CardDescription className="text-xs text-[#5E6C84]">
                    Configure status categories and optional work-in-progress
                    caps for this board.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      value={newColumnName}
                      onChange={(e) => setNewColumnName(e.target.value)}
                      placeholder="New column name (e.g. IN REVIEW)"
                      className="h-8 max-w-xs rounded-[3px] border-[#DFE1E6] text-xs uppercase focus-visible:border-[#2684FF]"
                    />
                    <select
                      value={newColumnCategory}
                      onChange={(e) =>
                        setNewColumnCategory(
                          e.target.value as BoardColumnConfig["category"],
                        )
                      }
                      className="h-8 rounded-[3px] border border-[#DFE1E6] bg-white px-2.5 text-xs text-[#42526E]"
                    >
                      <option value="TO_DO">TO_DO</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="DONE">DONE</option>
                    </select>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleAddColumn}
                      className="h-8 rounded-[3px] bg-[#0052CC] text-xs font-semibold text-white hover:bg-[#0747A6]"
                    >
                      Add column
                    </Button>
                  </div>

                  <div className="divide-y divide-[#EBECF0] rounded-[3px] border border-[#DFE1E6]">
                    {columns.map((col, idx) => (
                      <div
                        key={col.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-6 w-6 items-center justify-center rounded-[2px] bg-[#F4F5F7] font-mono text-[11px] font-semibold text-[#5E6C84]">
                            {idx + 1}
                          </span>
                          <div>
                            <div className="text-[13px] font-semibold text-[#172B4D]">
                              {col.name}
                            </div>
                            <div className="font-mono text-[10px] text-[#5E6C84]">
                              {col.category}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-1.5 text-xs text-[#5E6C84]">
                            WIP
                            <Input
                              type="number"
                              min={1}
                              value={col.wipLimit ?? ""}
                              onChange={(e) =>
                                handleUpdateWip(col.id, e.target.value)
                              }
                              placeholder="∞"
                              className="h-7 w-16 rounded-[3px] border-[#DFE1E6] text-center font-mono text-xs"
                            />
                          </label>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Remove ${col.name}`}
                            onClick={() => handleRemoveColumn(col.id)}
                            className="h-7 w-7 rounded-[3px] text-[#97A0AF] hover:bg-[#FFEBE6] hover:text-[#BF2600]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {section === "integrations" && (
              <Card className="rounded-[4px] border-[#DFE1E6] bg-white shadow-none">
                <CardHeader className="border-b border-[#EBECF0] px-5 py-3.5">
                  <CardTitle className="text-[15px] font-semibold text-[#172B4D]">
                    Decentralized & workflow integrations
                  </CardTitle>
                  <CardDescription className="text-xs text-[#5E6C84]">
                    Sync issue progress with pull requests, calendar events, and
                    workspace SSO policies.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 p-5">
                  <ToggleRow
                    icon={<GitBranch className="h-4 w-4 text-[#0052CC]" />}
                    title="GitHub Pull & Merge Request sync"
                    description="Automatically reflect PR review and merge milestones on linked issues."
                    checked={form.syncGitHubPrs}
                    onToggle={() =>
                      setForm((p) => ({
                        ...p,
                        syncGitHubPrs: !p.syncGitHubPrs,
                      }))
                    }
                  />
                  <Separator className="bg-[#EBECF0]" />
                  <ToggleRow
                    icon={<CalendarSync className="h-4 w-4 text-[#006C75]" />}
                    title="Google Calendar schedule link"
                    description="Align sprint checkpoints and deadlines with team calendar blocks."
                    checked={form.syncCalendarEvents}
                    onToggle={() =>
                      setForm((p) => ({
                        ...p,
                        syncCalendarEvents: !p.syncCalendarEvents,
                      }))
                    }
                  />
                  <Separator className="bg-[#EBECF0]" />
                  <ToggleRow
                    icon={<KeyRound className="h-4 w-4 text-[#403294]" />}
                    title="Enforce SSO for external contributors"
                    description="Require federated identity sign-in before accessing project boards."
                    checked={form.ssoRequired}
                    onToggle={() =>
                      setForm((p) => ({
                        ...p,
                        ssoRequired: !p.ssoRequired,
                      }))
                    }
                  />
                </CardContent>
              </Card>
            )}

            {section === "danger" && (
              <Card className="rounded-[4px] border-[#FFBDAD] bg-white shadow-none">
                <CardHeader className="border-b border-[#FFEBE6] bg-[#FFF8F6] px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <Archive className="h-4 w-4 text-[#BF2600]" />
                    <CardTitle className="text-[15px] font-semibold text-[#BF2600]">
                      Danger zone
                    </CardTitle>
                  </div>
                  <CardDescription className="text-xs text-[#7A1C0A]">
                    Deleting a project removes its issues and board history
                    permanently. Type the project key to confirm.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 p-5">
                  <div className="max-w-sm">
                    <label
                      htmlFor="confirm-delete-key"
                      className="mb-1.5 block text-xs font-semibold text-[#172B4D]"
                    >
                      Type{" "}
                      <span className="rounded-[2px] bg-[#F4F5F7] px-1.5 py-0.5 font-mono text-[#BF2600]">
                        {currentKey}
                      </span>{" "}
                      to confirm
                    </label>
                    <Input
                      id="confirm-delete-key"
                      value={confirmDeleteKey}
                      onChange={(e) => setConfirmDeleteKey(e.target.value)}
                      placeholder={currentKey}
                      className="h-9 rounded-[3px] border-[#FF8F73] font-mono text-xs uppercase focus-visible:border-[#BF2600]"
                    />
                  </div>

                  <Button
                    type="button"
                    variant="destructive"
                    disabled={
                      isDeleting ||
                      confirmDeleteKey.trim().toUpperCase() !== currentKey
                    }
                    onClick={() => void handleDeleteProject()}
                    className="h-8 gap-1.5 rounded-[3px] text-xs font-semibold"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {isDeleting ? "Deleting..." : "Delete project permanently"}
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  icon,
  title,
  description,
  checked,
  onToggle,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] border border-[#DFE1E6] bg-[#F4F5F7]">
          {icon}
        </span>
        <div>
          <div className="text-[13px] font-semibold text-[#172B4D]">
            {title}
          </div>
          <div className="text-xs text-[#5E6C84]">{description}</div>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors",
          checked ? "bg-[#0052CC]" : "bg-[#C1C7D0]",
        )}
      >
        <span
          className={cn(
            "inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform",
            checked ? "translate-x-4.5" : "translate-x-1",
          )}
        />
      </button>
    </div>
  );
}
