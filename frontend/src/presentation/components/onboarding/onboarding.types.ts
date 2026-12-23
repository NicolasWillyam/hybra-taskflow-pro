import {
  Building2,
  FolderKanban,
  LayoutTemplate,
  Sparkles,
} from "lucide-react";
import type * as React from "react";
import { container } from "@/infrastructure/config/container";

export type OnboardingStep = "site" | "work" | "template" | "create-project";

export const VALID_STEPS: OnboardingStep[] = [
  "site",
  "work",
  "template",
  "create-project",
];

export const ONBOARDING_STEPS: {
  key: OnboardingStep;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: "site",
    title: "Create your workspace",
    description: "Set name, handle & region",
    icon: Building2,
  },
  {
    key: "work",
    title: "Type of work",
    description: "Tell us what your team does",
    icon: Sparkles,
  },
  {
    key: "template",
    title: "Choose a template",
    description: "Pick your starting workflow",
    icon: LayoutTemplate,
  },
  {
    key: "create-project",
    title: "First project",
    description: "Launch your H-Pro board",
    icon: FolderKanban,
  },
];

export const COUNTRIES = [
  "Vietnam",
  "United States",
  "Singapore",
  "Japan",
  "United Kingdom",
  "Australia",
];

export interface WorkspaceFormData {
  id?: string;
  name: string;
  handle: string;
  billingCountry: string;
  logoUrl?: string | null;
}

export function toHandle(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function mapWorkspaceToForm(raw: unknown): WorkspaceFormData | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  const list = Array.isArray(obj.items)
    ? obj.items
    : Array.isArray(obj.workspaces)
      ? obj.workspaces
      : Array.isArray(obj.data)
        ? obj.data
        : Array.isArray(raw)
          ? raw
          : [obj];

  const ws = list[0] as Record<string, unknown> | undefined;
  if (!ws || typeof ws !== "object") return null;

  const id =
    typeof ws.id === "string"
      ? ws.id
      : typeof ws.workspaceId === "string"
        ? ws.workspaceId
        : undefined;

  return {
    id,
    name: String(ws.name ?? ws.title ?? ""),
    handle: String(ws.slug ?? ws.handle ?? ws.key ?? ""),
    billingCountry: String(ws.billingCountry ?? ws.country ?? "Vietnam"),
    logoUrl:
      typeof ws.logoUrl === "string"
        ? ws.logoUrl
        : typeof ws.avatarUrl === "string"
          ? ws.avatarUrl
          : null,
  };
}

export async function fetchCurrentWorkspace(): Promise<WorkspaceFormData | null> {
  const listed = await container.useCases.listWorkspaces.execute({
    offset: 0,
    limit: 10,
  });
  const first = mapWorkspaceToForm(listed);
  if (!first?.id) return first;

  try {
    const detail = await container.useCases.getWorkspace.execute(first.id);
    return mapWorkspaceToForm(detail) ?? first;
  } catch {
    return first;
  }
}

export async function saveWorkspace(
  payload: WorkspaceFormData,
): Promise<WorkspaceFormData> {
  const input = {
    name: payload.name,
    slug: payload.handle,
    handle: payload.handle,
    billingCountry: payload.billingCountry,
    logoUrl: payload.logoUrl ?? null,
  };

  if (payload.id) {
    const updated = await container.httpClient.patch<unknown>(
      `/workspaces/${encodeURIComponent(payload.id)}`,
      input,
    );
    return mapWorkspaceToForm(updated) ?? payload;
  }

  const created = await container.useCases.createWorkspace.execute(
    input as never,
  );
  return mapWorkspaceToForm(created) ?? payload;
}
