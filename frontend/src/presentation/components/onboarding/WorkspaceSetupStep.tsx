"use client";

import * as React from "react";
import { ChevronDown, Globe, Loader2, Search, Upload } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { safeAuthErrorMessage } from "@/infrastructure/http/safe-error-message";
import {
  COUNTRIES,
  fetchCurrentWorkspace,
  saveWorkspace,
  toHandle,
  type WorkspaceFormData,
} from "@/presentation/components/onboarding/onboarding.types";

interface WorkspaceSetupStepProps {
  initialData: WorkspaceFormData | null;
  onLoaded?: (data: WorkspaceFormData) => void;
  onContinue: (data: WorkspaceFormData) => void;
}

export function WorkspaceSetupStep({
  initialData,
  onLoaded,
  onContinue,
}: WorkspaceSetupStepProps) {
  const [workspace, setWorkspace] = React.useState<WorkspaceFormData>(() => ({
    id: initialData?.id,
    name: initialData?.name ?? "",
    handle: initialData?.handle ?? "",
    billingCountry: initialData?.billingCountry || "Vietnam",
    logoUrl: initialData?.logoUrl ?? null,
  }));
  const [loading, setLoading] = React.useState(!initialData);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [handleError, setHandleError] = React.useState<string | null>(null);
  const [handleTouched, setHandleTouched] = React.useState(
    Boolean(initialData?.handle),
  );
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const onLoadedRef = React.useRef(onLoaded);
  onLoadedRef.current = onLoaded;

  React.useEffect(() => {
    if (initialData) return;

    let active = true;
    (async () => {
      try {
        const data = await fetchCurrentWorkspace();
        if (active && data) {
          setWorkspace({
            id: data.id,
            name: data.name ?? "",
            handle: data.handle ?? "",
            billingCountry: data.billingCountry || "Vietnam",
            logoUrl: data.logoUrl ?? null,
          });
          if (data.handle) setHandleTouched(true);
          onLoadedRef.current?.(data);
        }
      } catch (err) {
        if (active) {
          setError(safeAuthErrorMessage(err, "Failed to load workspace"));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [initialData]);

  const handleNameChange = (value: string) => {
    setWorkspace((prev) => ({
      ...prev,
      name: value,
      handle: handleTouched ? prev.handle : toHandle(value),
    }));
    if (handleError) setHandleError(null);
    if (error) setError(null);
  };

  const handleHandleChange = (value: string) => {
    setHandleTouched(true);
    setWorkspace((prev) => ({ ...prev, handle: toHandle(value) }));
    if (handleError) setHandleError(null);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setError("Only PNG or JPEG files are supported.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Image size must be 10MB or less.");
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      setWorkspace((prev) => ({
        ...prev,
        logoUrl: typeof reader.result === "string" ? reader.result : null,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setHandleError(null);

    const trimmedName = workspace.name.trim();
    const cleanHandle = toHandle(workspace.handle);

    if (!trimmedName) {
      setError("Please enter a workspace name.");
      return;
    }
    if (!cleanHandle) {
      setHandleError("Please enter a workspace handle");
      return;
    }

    setSaving(true);
    try {
      // const saved = await saveWorkspace({
      //   ...workspace,
      //   name: trimmedName,
      //   handle: cleanHandle,
      // });
      setWorkspace(workspace);
      onContinue(workspace);
    } catch (err) {
      setError(safeAuthErrorMessage(err, "Failed to save workspace"));
    } finally {
      setSaving(false);
    }
  };

  const initialLetter = (workspace.name.trim()[0] || "H").toUpperCase();
  const displayName = workspace.name.trim() || "Your Workspace";

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center py-20 text-xs text-[#626f86]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#0c66e4]" />
        Loading workspace...
      </div>
    );
  }

  return (
    <div className="grid flex-1 grid-cols-1 xl:grid-cols-[minmax(0,440px)_1fr]">
      <div className="flex flex-col justify-center px-6 py-8 sm:px-10">
        <div className="mx-auto w-full max-w-[380px]">
          <span className="text-[11px] font-semibold text-[#626f86]">
            1 / 4
          </span>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#172b4d]">
            {workspace.id ? "Update your workspace" : "Create your workspace"}
          </h1>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-[6px] border border-[#f87168] bg-[#ffeceb] px-3 py-2 text-xs text-[#ae2e24]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-[#0c66e4] text-xl font-bold text-white shadow-xs">
                {workspace.logoUrl ? (
                  <img
                    src={workspace.logoUrl}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initialLetter
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#172b4d]">
                  Workspace logo
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-8 cursor-pointer rounded-[6px] border-[#dcdfe4] px-3 text-xs font-medium text-[#172b4d] hover:bg-[#f7f8f9]"
                  >
                    <Upload className="mr-1.5 h-3.5 w-3.5" />
                    Upload image
                  </Button>
                  <button
                    type="button"
                    disabled={!workspace.logoUrl}
                    onClick={() =>
                      setWorkspace((prev) => ({ ...prev, logoUrl: null }))
                    }
                    className="cursor-pointer rounded-[6px] px-2.5 py-1.5 text-xs font-medium text-[#44546f] hover:bg-[#f7f8f9] disabled:cursor-not-allowed disabled:text-[#a5adba]"
                  >
                    Remove
                  </button>
                </div>
                <p className="mt-1 text-[10px] text-[#626f86]">
                  *.png, *.jpeg files up to 10MB at least 400px by 400px
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="ws-name"
                className="mb-1 block text-xs font-semibold text-[#44546f]"
              >
                Workspace name
              </label>
              <Input
                id="ws-name"
                required
                placeholder="e.g. H-Pro Team"
                value={workspace.name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="h-10 rounded-[6px] border-[#dcdfe4] bg-white text-sm text-[#172b4d] focus-visible:border-[#0c66e4] focus-visible:ring-1 focus-visible:ring-[#0c66e4]"
              />
            </div>

            <div>
              <label
                htmlFor="ws-handle"
                className="mb-1 block text-xs font-semibold text-[#44546f]"
              >
                Workspace handle
              </label>
              <div
                className={`flex h-10 items-center overflow-hidden rounded-[6px] border bg-white transition-colors ${
                  handleError
                    ? "border-[#f87168] ring-1 ring-[#f87168]"
                    : "border-[#dcdfe4] focus-within:border-[#0c66e4] focus-within:ring-1 focus-within:ring-[#0c66e4]"
                }`}
              >
                <span className="flex h-full shrink-0 items-center border-r border-[#dcdfe4] bg-[#f7f8f9] px-2.5 text-xs text-[#626f86]">
                  <Globe className="mr-1.5 h-3.5 w-3.5" />
                  app.hpro.vn/
                </span>
                <input
                  id="ws-handle"
                  type="text"
                  placeholder="your-workspace"
                  value={workspace.handle}
                  onChange={(e) => handleHandleChange(e.target.value)}
                  className="h-full w-full min-w-0 bg-white px-2.5 text-sm text-[#172b4d] outline-none placeholder:text-[#8590a2]"
                />
              </div>
              {handleError && (
                <p className="mt-1 text-[11px] font-medium text-[#c9372c]">
                  {handleError}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="ws-country"
                className="mb-1 block text-xs font-semibold text-[#44546f]"
              >
                Billing country
              </label>
              <div className="relative">
                <select
                  id="ws-country"
                  value={workspace.billingCountry}
                  onChange={(e) =>
                    setWorkspace((prev) => ({
                      ...prev,
                      billingCountry: e.target.value,
                    }))
                  }
                  className="h-10 w-full appearance-none rounded-[6px] border border-[#dcdfe4] bg-white px-3 pr-9 text-sm text-[#172b4d] outline-none focus:border-[#0c66e4] focus:ring-1 focus:ring-[#0c66e4]"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#626f86]" />
              </div>
            </div>

            <Button
              type="submit"
              disabled={saving}
              className="h-10 w-full cursor-pointer rounded-[8px] bg-[#0c66e4] font-semibold text-white hover:bg-[#0055cc]"
            >
              {saving ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </span>
              ) : (
                "Continue"
              )}
            </Button>
          </form>
        </div>
      </div>

      <div className="hidden items-center justify-center border-l border-[#dcdfe4] bg-[#f7f8f9] p-8 xl:flex">
        <div className="w-full max-w-[380px] rounded-[12px] border border-[#dcdfe4] bg-white shadow-[0_12px_32px_rgba(9,30,66,0.08)]">
          <div className="m-3 rounded-[10px] border-2 border-[#0c66e4]/60 bg-white p-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[6px] bg-[#0c66e4] text-sm font-bold text-white">
                  {workspace.logoUrl ? (
                    <img
                      src={workspace.logoUrl}
                      alt={displayName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initialLetter
                  )}
                </div>
                <span className="truncate text-sm font-semibold text-[#172b4d]">
                  {displayName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#626f86]" />
              </div>
              <span className="rounded-[4px] bg-[#e9f2ff] px-2 py-0.5 text-[10px] font-semibold text-[#0c66e4]">
                Free
              </span>
            </div>

            <div className="mt-3 flex h-8 items-center gap-2 rounded-[6px] border border-[#dcdfe4] bg-[#f7f8f9] px-2.5 text-xs text-[#8590a2]">
              <Search className="h-3.5 w-3.5" />
              <span>Search issues, boards...</span>
            </div>
          </div>

          <div className="space-y-3 px-4 pt-1 pb-5">
            <div className="flex items-center gap-2.5">
              <span className="h-3.5 w-3.5 rounded-[4px] bg-[#e9f2ff]" />
              <span className="h-2.5 w-28 rounded-full bg-[#dcdfe4]" />
            </div>
            <div className="flex items-center gap-2.5">
              <span className="h-3.5 w-3.5 rounded-[4px] bg-[#e3fcef]" />
              <span className="h-2.5 w-36 rounded-full bg-[#e9ecef]" />
            </div>
            <div className="flex items-center gap-2.5">
              <span className="h-3.5 w-3.5 rounded-[4px] bg-[#fff7d6]" />
              <span className="h-2.5 w-24 rounded-full bg-[#e9ecef]" />
            </div>
            <div className="mt-4 border-t border-[#dcdfe4] pt-3 text-[11px] text-[#626f86]">
              app.hybra.vn/{workspace.handle || "your-workspace"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
