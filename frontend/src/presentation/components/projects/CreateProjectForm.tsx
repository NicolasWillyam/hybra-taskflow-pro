"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  FolderKanban,
  Loader2,
  Lock,
  RotateCw,
  Users,
} from "lucide-react";
import type { CreateProjectInput } from "@/domain/repositories/project.repository";
import { container } from "@/infrastructure/config/container";
import { safeApiErrorMessage } from "@/infrastructure/http/safe-api-error-message";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchCurrentWorkspace } from "@/presentation/components/onboarding/onboarding.types";

const WORKSPACE_ID_STORAGE_KEY = "hpro_onboarding_workspace_id";

export interface WorkspaceRef {
  id: string;
  name?: string;
  slug?: string;
  ownerId?: string;
}

interface CreateProjectFormProps {
  workspaceId?: string;
  selectedWorkspace?: WorkspaceRef | null;
  initialName?: string;
  initialTemplate?: string;
  workTypeLabel?: string;
  leadId?: string;
  onBack?: () => void;
  onCreated?: (project: { id: string; workspaceId?: string }) => void;
  projectCreationBlocked?: boolean;
}

function generateKey(name: string): string {
  const normalized = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s-]+/g, " ")
    .trim();

  if (!normalized) return "HP";

  const words = normalized.split(/[\s-]+/).filter(Boolean);
  if (words.length >= 2) {
    const initials = words
      .map((w) => w[0] || "")
      .join("")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
    if (initials.length >= 2) return initials.slice(0, 6);
  }

  const compact = normalized.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const lettersOnly = compact.replace(/[^A-Z]/g, "");
  const base = lettersOnly || compact;
  return (base || "HP").slice(0, 4);
}

function mapTemplateToKey(
  template: string,
): NonNullable<CreateProjectInput["templateKey"]> {
  const normalized = template.trim().toLowerCase();
  if (normalized.includes("kanban")) return "KANBAN";
  if (normalized.includes("scrum")) return "SCRUM";
  return "SCRUM";
}

function mapProjectTypeToStyle(
  projectType: string,
): NonNullable<CreateProjectInput["style"]> {
  return projectType === "Company-managed" ? "COMPANY_MANAGED" : "TEAM_MANAGED";
}

function mapAccessToLevel(
  access: string,
): NonNullable<CreateProjectInput["accessLevel"]> {
  if (access === "Private") return "PRIVATE";
  if (access === "Limited") return "RESTRICTED";
  return "OPEN";
}

function slugifyKey(key: string): string {
  return key
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function buildGeneratedProjectUrl(
  workspace: WorkspaceRef | null,
  projectKey: string,
  resolvedLeadId?: string,
): string {
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "http://localhost:3000";
  const slugKey = slugifyKey(projectKey) || "project";

  if (resolvedLeadId) {
    return `${origin}/w/personal-${encodeURIComponent(resolvedLeadId)}/projects/${slugKey}`;
  }
  const wsSegment = workspace?.slug || workspace?.id || "workspace";
  return `${origin}/w/${encodeURIComponent(wsSegment)}/projects/${slugKey}`;
}

function extractCreatedProjectId(raw: unknown): string | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const nested =
    obj.data && typeof obj.data === "object"
      ? (obj.data as Record<string, unknown>)
      : obj.project && typeof obj.project === "object"
        ? (obj.project as Record<string, unknown>)
        : obj;

  if (typeof nested.id === "string" && nested.id) return nested.id;
  if (typeof nested.projectId === "string" && nested.projectId) {
    return nested.projectId;
  }
  return null;
}

function readStoredWorkspaceId(): string {
  if (typeof window === "undefined") return "";
  try {
    return (
      window.sessionStorage.getItem(WORKSPACE_ID_STORAGE_KEY) || ""
    ).trim();
  } catch {
    return "";
  }
}

function writeStoredWorkspaceId(id: string): void {
  if (typeof window === "undefined" || !id) return;
  try {
    window.sessionStorage.setItem(WORKSPACE_ID_STORAGE_KEY, id);
  } catch {
    // Ignore storage errors
  }
}

export function CreateProjectForm({
  workspaceId,
  selectedWorkspace,
  initialName = "",
  initialTemplate = "Web design process",
  workTypeLabel = "Design",
  leadId = "",
  onBack,
  onCreated,
  projectCreationBlocked = false,
}: CreateProjectFormProps) {
  const router = useRouter();

  const [name, setName] = React.useState(initialName);
  const [description, setDescription] = React.useState("");
  const [key, setKey] = React.useState(
    initialName ? generateKey(initialName) : "",
  );
  const [keyTouched, setKeyTouched] = React.useState(false);
  const [projectType, setProjectType] = React.useState("Team-managed");
  const [access, setAccess] = React.useState("Open");
  const [defaultAssignee, setDefaultAssignee] =
    React.useState<NonNullable<CreateProjectInput["defaultAssignee"]>>(
      "PROJECT_LEAD",
    );
  const [resolvedLeadId, setResolvedLeadId] = React.useState(leadId.trim());
  const [avatarUrl, setAvatarUrl] = React.useState("");
  const [showMore, setShowMore] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fallbackWorkspace, setFallbackWorkspace] =
    React.useState<WorkspaceRef | null>(null);
  const [resolvingWorkspace, setResolvingWorkspace] = React.useState(false);

  const propWorkspaceId = (workspaceId || selectedWorkspace?.id || "").trim();

  React.useEffect(() => {
    let active = true;

    if (propWorkspaceId) {
      writeStoredWorkspaceId(propWorkspaceId);
      setFallbackWorkspace((prev) =>
        prev?.id === propWorkspaceId
          ? prev
          : {
              id: propWorkspaceId,
              name: selectedWorkspace?.name,
              slug: selectedWorkspace?.slug,
              ownerId: selectedWorkspace?.ownerId,
            },
      );
    } else {
      const storedId = readStoredWorkspaceId();
      if (storedId) {
        setFallbackWorkspace((prev) => prev ?? { id: storedId });
      }
    }

    setResolvingWorkspace(true);
    void Promise.allSettled([
      propWorkspaceId ? Promise.resolve(null) : fetchCurrentWorkspace(),
      container.useCases.getCurrentUser.execute(),
    ])
      .then(([wsResult, meResult]) => {
        if (!active) return;

        if (wsResult.status === "fulfilled" && wsResult.value?.id) {
          const ws = wsResult.value;
          writeStoredWorkspaceId(ws.id);
          setFallbackWorkspace({
            id: ws.id,
            name: ws.name,
          });
        }

        const currentUserId =
          meResult.status === "fulfilled" &&
          meResult.value &&
          typeof (meResult.value as { id?: unknown }).id === "string"
            ? (meResult.value as { id: string }).id
            : "";

        setResolvedLeadId(
          leadId.trim() ||
            currentUserId ||
            selectedWorkspace?.ownerId ||
            fallbackWorkspace?.ownerId ||
            "",
        );
      })
      .finally(() => {
        if (active) setResolvingWorkspace(false);
      });

    return () => {
      active = false;
    };
  }, [
    propWorkspaceId,
    selectedWorkspace?.name,
    selectedWorkspace?.slug,
    selectedWorkspace?.ownerId,
    fallbackWorkspace?.ownerId,
    leadId,
  ]);

  const activeWorkspace = selectedWorkspace ?? fallbackWorkspace;
  const resolvedWorkspaceId = (
    propWorkspaceId ||
    fallbackWorkspace?.id ||
    ""
  ).trim();
  const isBlocked = projectCreationBlocked || !resolvedWorkspaceId;

  const handleNameChange = (val: string) => {
    setName(val);
    if (!keyTouched) {
      setKey(generateKey(val));
    }
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Please enter a project name.");
      return;
    }

    if (!resolvedWorkspaceId) {
      setError(
        "Missing workspace association. Please complete step 1 before creating a project.",
      );
      return;
    }

    if (projectCreationBlocked) {
      return;
    }

    const trimmedKey = (key || generateKey(trimmedName))
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 20);

    if (!/^[A-Z][A-Z0-9]{1,19}$/.test(trimmedKey)) {
      setError("Project key must be 2–20 uppercase alphanumeric characters.");
      return;
    }

    const leadForPayload =
      resolvedLeadId.trim() || activeWorkspace?.ownerId || undefined;
    const generatedUrl = buildGeneratedProjectUrl(
      activeWorkspace,
      trimmedKey,
      leadForPayload,
    );

    const dto: CreateProjectInput = {
      workspaceId: resolvedWorkspaceId,
      key: trimmedKey,
      name: trimmedName,
      description: description.trim() || undefined,
      projectTypeKey: "SOFTWARE",
      style: mapProjectTypeToStyle(projectType),
      templateKey: mapTemplateToKey(initialTemplate),
      accessLevel: mapAccessToLevel(access),
      defaultAssignee,
      leadId: leadForPayload,
      url: generatedUrl,
      avatarUrl: avatarUrl.trim() || undefined,
    };

    setSubmitting(true);
    try {
      const created = await container.useCases.createProject.execute(dto);
      const createdId = extractCreatedProjectId(created) ?? created?.id ?? null;

      if (!createdId) {
        throw new Error("Project was created but no project ID was returned.");
      }

      onCreated?.({ id: createdId, workspaceId: resolvedWorkspaceId });
      router.push(`/projects/${encodeURIComponent(createdId)}/board`);
    } catch (err) {
      setError(safeApiErrorMessage(err, "Failed to create project"));
    } finally {
      setSubmitting(false);
    }
  };

  const displayKey = (key || generateKey(name) || "KEY-1").toUpperCase();

  return (
    <div className="w-full max-w-[1120px]">
      <div className="mb-5 flex items-center justify-between">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#44546f] hover:text-[#0c66e4]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to project template</span>
          </button>
        ) : (
          <div />
        )}
        <span className="text-[11px] font-semibold text-[#626f86]">4 / 4</span>
      </div>

      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h1 className="text-xl font-semibold tracking-tight text-[#172b4d]">
            Create project
          </h1>
          <p className="mt-1.5 text-xs leading-5 text-[#44546f]">
            Explore what&apos;s possible when you collaborate with your team.
            Edit project details anytime in project settings.
          </p>

          {resolvingWorkspace && !resolvedWorkspaceId && (
            <div
              role="status"
              className="mt-4 flex items-center gap-2 rounded-[8px] border border-[#dcdfe4] bg-[#f7f8f9] p-3 text-xs text-[#44546f]"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0c66e4]" />
              <span>Resolving workspace...</span>
            </div>
          )}

          {!resolvingWorkspace && isBlocked && (
            <div
              role="status"
              className="mt-4 rounded-[8px] border border-[#f5cd47] bg-[#fff7d6] p-3 text-xs leading-5 text-[#172b4d]"
            >
              {resolvedWorkspaceId
                ? "Project creation is temporarily blocked until workspace association is enabled."
                : "Select or create a workspace in step 1 before creating your first project."}
            </div>
          )}

          {resolvedWorkspaceId && (
            <p className="mt-2 text-[11px] text-[#626f86]">
              Workspace:{" "}
              <span className="font-semibold text-[#172b4d]">
                {activeWorkspace?.name || resolvedWorkspaceId}
              </span>
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-[6px] border border-[#f87168] bg-[#ffeceb] px-3 py-2 text-xs text-[#ae2e24]"
            >
              {error}
            </div>
          )}

          <p className="mt-3 text-[11px] text-[#626f86]">
            Required fields are marked with an asterisk{" "}
            <span className="text-[#c9372c]">*</span>
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="proj-name"
                className="mb-1 block text-xs font-semibold text-[#44546f]"
              >
                Name <span className="text-[#c9372c]">*</span>
              </label>
              <Input
                id="proj-name"
                required
                placeholder="Try a team name, project goal, milestone..."
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="h-10 rounded-[6px] border-[#dcdfe4] bg-white text-sm text-[#172b4d] focus-visible:border-[#0c66e4] focus-visible:ring-1 focus-visible:ring-[#0c66e4]"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#44546f]">
                  Template
                </span>
                {onBack && (
                  <button
                    type="button"
                    onClick={onBack}
                    className="cursor-pointer text-xs font-medium text-[#0c66e4] hover:underline"
                  >
                    More templates
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={onBack}
                className="flex w-full cursor-pointer items-center justify-between rounded-[8px] border border-[#dcdfe4] bg-white p-3 text-left transition-colors hover:border-[#8590a2] hover:bg-[#f7f8f9]"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] bg-[#e9f2ff] text-[#0c66e4]">
                    <FolderKanban className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="inline-block rounded-[4px] bg-[#e9f2ff] px-1.5 py-0.5 text-[10px] font-semibold text-[#0c66e4] uppercase">
                      Recommended
                    </span>
                    <div className="mt-1 text-xs font-semibold text-[#172b4d]">
                      {initialTemplate}
                    </div>
                    <div className="text-[11px] font-medium text-[#626f86]">
                      H-Pro · {workTypeLabel}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-4 text-[#44546f]">
                      For designers and developers to track web design tasks and
                      stay aligned.
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#626f86]" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowMore((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#0c66e4] hover:underline"
            >
              {showMore ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>Show more</span>
            </button>

            {showMore && (
              <div className="space-y-4 rounded-[8px] border border-[#dcdfe4] bg-[#f7f8f9] p-3.5">
                <div>
                  <label
                    htmlFor="proj-desc"
                    className="mb-1 block text-xs font-semibold text-[#44546f]"
                  >
                    Description
                  </label>
                  <Input
                    id="proj-desc"
                    placeholder="Short project summary..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="h-9 rounded-[6px] border-[#dcdfe4] bg-white text-xs text-[#172b4d] focus-visible:border-[#0c66e4] focus-visible:ring-1 focus-visible:ring-[#0c66e4]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="proj-type"
                    className="mb-1 block text-xs font-semibold text-[#44546f]"
                  >
                    Project type
                  </label>
                  <Select value={projectType} onValueChange={setProjectType}>
                    <SelectTrigger
                      id="proj-type"
                      className="h-9 w-full rounded-[6px] border-[#dcdfe4] bg-white text-xs text-[#172b4d] focus:border-[#0c66e4] focus:ring-1 focus:ring-[#0c66e4]"
                    >
                      <SelectValue placeholder="Select project type" />
                    </SelectTrigger>
                    <SelectContent className="rounded-[6px] border-[#dcdfe4] bg-white text-[#172b4d]">
                      <SelectItem value="Team-managed" className="text-xs">
                        Team-managed
                      </SelectItem>
                      <SelectItem value="Company-managed" className="text-xs">
                        Company-managed
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="proj-key"
                      className="text-xs font-semibold text-[#44546f]"
                    >
                      Key <span className="text-[#c9372c]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setKeyTouched(false);
                        setKey(generateKey(name));
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#0c66e4] hover:underline"
                    >
                      <RotateCw className="h-3 w-3" />
                      Auto
                    </button>
                  </div>
                  <Input
                    id="proj-key"
                    required
                    maxLength={20}
                    value={key}
                    onChange={(e) => {
                      setKeyTouched(true);
                      setKey(
                        e.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9]/g, "")
                          .slice(0, 20),
                      );
                    }}
                    className="h-9 max-w-[220px] rounded-[6px] border-[#dcdfe4] bg-white font-mono text-xs text-[#172b4d] uppercase focus-visible:border-[#0c66e4] focus-visible:ring-1 focus-visible:ring-[#0c66e4]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="proj-access"
                    className="mb-1 block text-xs font-semibold text-[#44546f]"
                  >
                    Access <span className="text-[#c9372c]">*</span>
                  </label>
                  <Select value={access} onValueChange={setAccess}>
                    <SelectTrigger
                      id="proj-access"
                      className="h-9 w-full rounded-[6px] border-[#dcdfe4] bg-white text-xs text-[#172b4d] focus:border-[#0c66e4] focus:ring-1 focus:ring-[#0c66e4]"
                    >
                      <SelectValue placeholder="Select access level" />
                    </SelectTrigger>
                    <SelectContent className="rounded-[6px] border-[#dcdfe4] bg-white text-[#172b4d]">
                      <SelectItem value="Open" className="text-xs">
                        Open
                      </SelectItem>
                      <SelectItem value="Limited" className="text-xs">
                        Limited
                      </SelectItem>
                      <SelectItem value="Private" className="text-xs">
                        Private
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label
                    htmlFor="proj-assignee"
                    className="mb-1 block text-xs font-semibold text-[#44546f]"
                  >
                    Default assignee
                  </label>
                  <Select
                    value={defaultAssignee}
                    onValueChange={(v) =>
                      setDefaultAssignee(
                        v as NonNullable<CreateProjectInput["defaultAssignee"]>,
                      )
                    }
                  >
                    <SelectTrigger
                      id="proj-assignee"
                      className="h-9 w-full rounded-[6px] border-[#dcdfe4] bg-white text-xs text-[#172b4d] focus:border-[#0c66e4] focus:ring-1 focus:ring-[#0c66e4]"
                    >
                      <SelectValue placeholder="Select default assignee" />
                    </SelectTrigger>
                    <SelectContent className="rounded-[6px] border-[#dcdfe4] bg-white text-[#172b4d]">
                      <SelectItem value="PROJECT_LEAD" className="text-xs">
                        Project lead
                      </SelectItem>
                      <SelectItem value="UNASSIGNED" className="text-xs">
                        Unassigned
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label
                    htmlFor="proj-avatar"
                    className="mb-1 block text-xs font-semibold text-[#44546f]"
                  >
                    Avatar URL
                  </label>
                  <Input
                    id="proj-avatar"
                    placeholder="https://..."
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    className="h-9 rounded-[6px] border-[#dcdfe4] bg-white text-xs text-[#172b4d] focus-visible:border-[#0c66e4] focus-visible:ring-1 focus-visible:ring-[#0c66e4]"
                  />
                </div>
              </div>
            )}

            <div className="pt-2">
              <Button
                type="submit"
                disabled={submitting || isBlocked}
                className="h-10 w-full cursor-pointer rounded-[8px] bg-[#0c66e4] text-xs font-semibold text-white hover:bg-[#0055cc] sm:w-auto sm:px-6"
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating...
                  </span>
                ) : (
                  "Create Project"
                )}
              </Button>
            </div>
          </form>
        </div>

        {/* Live Board Preview */}
        <div className="hidden lg:col-span-7 lg:flex lg:items-center lg:justify-center">
          <div className="relative flex h-[390px] w-full max-w-[540px] items-center justify-center rounded-[12px] border border-[#dcdfe4] bg-[#f7f8f9] p-6">
            <div className="h-64 w-72 rounded-[42%_58%_65%_35%/40%_45%_55%_60%] bg-[#0c66e4]/15" />
            <div className="absolute w-full max-w-[440px] rounded-[10px] border border-[#dcdfe4] bg-white p-4 shadow-[0_12px_32px_rgba(9,30,66,0.08)]">
              <div className="mb-3 flex items-center justify-between border-b border-[#f1f2f4] pb-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] bg-[#0c66e4] text-white">
                    <Lock className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate text-xs font-semibold text-[#172b4d]">
                    {name.trim() || "Untitled project"}
                  </span>
                </div>
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] bg-[#e9f2ff] text-[10px] font-bold text-[#0c66e4]">
                  {displayKey.slice(0, 2)}
                </span>
              </div>

              <div className="grid grid-cols-12 gap-3 text-xs">
                <div className="col-span-3 flex flex-col justify-between border-r border-[#f1f2f4] pr-2">
                  <div className="space-y-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <div key={n} className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-[3px] bg-[#dcdfe4]" />
                        <span className="h-2 w-full rounded bg-[#f1f2f4]" />
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 flex items-center gap-1 text-[10px] text-[#626f86]">
                    <Users className="h-3 w-3 shrink-0" />
                    <span className="truncate">{projectType}</span>
                  </div>
                </div>

                <div className="col-span-9 divide-y divide-[#f1f2f4]">
                  {[
                    { idx: 1, bar: "bg-[#dcdfe4]", dot: "bg-[#f87168]" },
                    { idx: 2, bar: "bg-[#dcdfe4]", dot: "bg-[#579dff]" },
                    { idx: 3, bar: "bg-[#cce0ff]", dot: "bg-[#f87168]" },
                    { idx: 4, bar: "bg-[#cce0ff]", dot: "bg-[#f87168]" },
                    { idx: 5, bar: "bg-[#cce0ff]", dot: "bg-[#f87168]" },
                    { idx: 6, bar: "bg-[#baf3db]", dot: "bg-[#579dff]" },
                  ].map((row) => (
                    <div
                      key={row.idx}
                      className="flex items-center justify-between py-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="h-3 w-3 rounded-[3px] border border-[#0c66e4] bg-[#e9f2ff]" />
                        <span className="text-[11px] font-semibold text-[#0c66e4]">
                          {displayKey}-{row.idx}
                        </span>
                        <span className="h-2 w-24 rounded bg-[#f1f2f4]" />
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-10 rounded-[3px] ${row.bar}`}
                        />
                        <span
                          className={`h-3 w-3 rounded-full opacity-80 ${row.dot}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
