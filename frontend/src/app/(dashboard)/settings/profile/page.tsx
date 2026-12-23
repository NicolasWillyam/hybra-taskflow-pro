"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  AtSign,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  KeyRound,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useProfileSettings } from "@/presentation/hooks/useProfileSettings";
import { APP_ROUTES } from "@/shared/constants/routes";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

function initials(name: string, email: string) {
  const words = (name.trim() || email.split("@")[0] || "U").split(/\s+/);
  return words.length > 1
    ? `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase()
    : words[0].slice(0, 2).toUpperCase();
}

const TIMEZONE_PRESETS = ["Asia/Ho_Chi_Minh", "Asia/Bangkok", "UTC"] as const;
const LOCALE_PRESETS = ["vi-VN", "en-US"] as const;

export default function ProfileSettingsPage() {
  const {
    profile,
    form,
    loading,
    saving,
    isDirty,
    errorMessage,
    successMessage,
    updateField,
    discardChanges,
    saveProfile,
    reload,
  } = useProfileSettings();

  const [copiedEmail, setCopiedEmail] = useState(false);

  const previewName =
    form.displayName.trim() ||
    [form.firstName, form.lastName].filter(Boolean).join(" ") ||
    profile.email ||
    "User";

  const avatarInitials = useMemo(
    () => initials(previewName, profile.email),
    [previewName, profile.email],
  );

  const completeness = useMemo(() => {
    const checks = [
      Boolean(form.firstName.trim()),
      Boolean(form.lastName.trim()),
      Boolean(form.displayName.trim()),
      Boolean(form.phone.trim()),
      Boolean(form.timezone.trim()),
      Boolean(form.locale.trim()),
      Boolean(form.dateOfBirth.trim()),
    ];
    const done = checks.filter(Boolean).length;
    return {
      done,
      total: checks.length,
      pct: Math.round((done / checks.length) * 100),
    };
  }, [form]);

  const handleCopyEmail = () => {
    if (!profile.email || typeof navigator === "undefined") return;
    void navigator.clipboard?.writeText(profile.email);
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 1800);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    void saveProfile();
  };

  const isDisabled = loading || saving;

  return (
    <div className="flex-1 overflow-y-auto bg-[#F4F5F7]">
      <div className="mx-auto max-w-5xl px-6 py-7">
        {/* Jira Account Header */}
        <Card className="overflow-hidden rounded-[4px] border-[#DFE1E6] bg-white shadow-[0_1px_1px_rgba(9,30,66,0.05)]">
          <div aria-hidden="true" className="h-[3px] w-full bg-[#0052CC]" />
          <CardHeader className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Badge className="h-5 rounded-[3px] border-transparent bg-[#DEEBFF] px-1.5 text-[10px] font-bold tracking-wider text-[#0052CC] uppercase">
                    <Sparkles className="mr-1 h-3 w-3" />
                    Account Settings
                  </Badge>
                  <span className="text-xs text-[#5E6C84]">/ Profile</span>
                </div>
                <h1 className="mt-2 text-[24px] font-semibold tracking-tight text-[#172B4D]">
                  Profile
                </h1>
                <p className="mt-0.5 text-[13px] text-[#5E6C84]">
                  Manage the personal details, regional preferences, and avatar
                  used across HYBRA.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  render={
                    <Link href={APP_ROUTES.SETTINGS_SECURITY}>
                      <KeyRound className="h-3.5 w-3.5" />
                      Security
                    </Link>
                  }
                  className="h-8 gap-1.5 rounded-[3px] border-[#DFE1E6] bg-white text-xs font-medium text-[#42526E] hover:bg-[#F4F5F7]"
                />
                <Button
                  size="sm"
                  variant="outline"
                  render={
                    <Link href={APP_ROUTES.SETTINGS_ACCESS_CONTROL}>
                      <Shield className="h-3.5 w-3.5" />
                      Access control
                    </Link>
                  }
                  className="h-8 gap-1.5 rounded-[3px] border-[#DFE1E6] bg-white text-xs font-medium text-[#42526E] hover:bg-[#F4F5F7]"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void reload()}
                  disabled={isDisabled}
                  aria-label="Reload profile"
                  className="h-8 w-8 rounded-[3px] border-[#DFE1E6] bg-white p-0 text-[#42526E] hover:bg-[#F4F5F7]"
                >
                  <RefreshCw
                    className={cn("h-3.5 w-3.5", loading && "animate-spin")}
                  />
                </Button>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Alerts */}
        {errorMessage && (
          <Card
            role="alert"
            className="mt-4 rounded-[3px] border-[#FFBDAD] bg-[#FFEBE6] shadow-none"
          >
            <CardContent className="flex items-center gap-2.5 py-3 text-[13px] text-[#BF2600]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </CardContent>
          </Card>
        )}

        {successMessage && (
          <Card
            role="status"
            className="mt-4 rounded-[3px] border-[#ABF5D1] bg-[#E3FCEF] shadow-none"
          >
            <CardContent className="flex items-center gap-2.5 py-3 text-[13px] text-[#006644]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </CardContent>
          </Card>
        )}

        <form onSubmit={submit} className="mt-5 space-y-5">
          {/* Identity Preview Card */}
          <Card className="rounded-[4px] border-[#DFE1E6] bg-white shadow-none">
            <CardContent className="flex flex-wrap items-center justify-between gap-5 p-6">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 rounded-[4px] border border-[#DFE1E6]">
                  <AvatarImage
                    src={form.avatarUrl}
                    alt={previewName}
                    className="object-cover"
                  />
                  <AvatarFallback className="rounded-[4px] bg-[#DEEBFF] text-base font-bold text-[#0052CC]">
                    {avatarInitials}
                  </AvatarFallback>
                </Avatar>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[16px] font-semibold text-[#172B4D]">
                      {previewName}
                    </h2>
                    <Badge
                      variant="secondary"
                      className={cn(
                        "h-5 rounded-[3px] px-1.5 text-[10px] font-bold uppercase",
                        isDirty
                          ? "bg-[#FFF0B3] text-[#974F0C]"
                          : "bg-[#E3FCEF] text-[#006644]",
                      )}
                    >
                      {isDirty ? "Unsaved edits" : "Synced"}
                    </Badge>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5E6C84]">
                    <span>{profile.email || "Account profile"}</span>
                    {profile.email && (
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-[3px] border border-[#DFE1E6] bg-[#F4F5F7] px-1.5 py-0.5 text-[11px] font-medium text-[#42526E] hover:border-[#2684FF] hover:text-[#0052CC]"
                      >
                        {copiedEmail ? (
                          <Check className="h-3 w-3 text-[#006644]" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedEmail ? "Copied" : "Copy"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="w-full max-w-[240px] rounded-[3px] border border-[#EBECF0] bg-[#FAFBFC] p-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#42526E]">
                    Profile completeness
                  </span>
                  <span className="font-mono font-bold text-[#0052CC]">
                    {completeness.pct}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#DFE1E6]">
                  <div
                    className="h-full rounded-full bg-[#0052CC] transition-all duration-300"
                    style={{ width: `${completeness.pct}%` }}
                  />
                </div>
                <p className="mt-1 text-[10px] text-[#5E6C84]">
                  {completeness.done}/{completeness.total} optional fields
                  filled
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Identity & Contact */}
          <Card className="rounded-[4px] border-[#DFE1E6] bg-white shadow-none">
            <CardHeader className="border-b border-[#EBECF0] px-6 py-4">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-[#0052CC]" />
                <CardTitle className="text-[15px] font-semibold text-[#172B4D]">
                  Personal details
                </CardTitle>
              </div>
              <CardDescription className="text-xs text-[#5E6C84]">
                Shown on assigned issues, comments, and activity mentions.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 p-6 md:grid-cols-2">
              <Field label="First name" id="firstName">
                <Input
                  id="firstName"
                  value={form.firstName}
                  onChange={(e) => updateField("firstName", e.target.value)}
                  disabled={isDisabled}
                  className="h-9 rounded-[3px] border-[#DFE1E6] bg-white text-[13px] focus-visible:border-[#2684FF]"
                />
              </Field>
              <Field label="Last name" id="lastName">
                <Input
                  id="lastName"
                  value={form.lastName}
                  onChange={(e) => updateField("lastName", e.target.value)}
                  disabled={isDisabled}
                  className="h-9 rounded-[3px] border-[#DFE1E6] bg-white text-[13px] focus-visible:border-[#2684FF]"
                />
              </Field>
              <Field label="Display name" id="displayName">
                <Input
                  id="displayName"
                  value={form.displayName}
                  onChange={(e) => updateField("displayName", e.target.value)}
                  disabled={isDisabled}
                  className="h-9 rounded-[3px] border-[#DFE1E6] bg-white text-[13px] focus-visible:border-[#2684FF]"
                />
              </Field>
              <Field label="Avatar URL" id="avatarUrl">
                <Input
                  id="avatarUrl"
                  type="url"
                  value={form.avatarUrl}
                  onChange={(e) => updateField("avatarUrl", e.target.value)}
                  disabled={isDisabled}
                  placeholder="https://..."
                  className="h-9 rounded-[3px] border-[#DFE1E6] bg-white text-[13px] focus-visible:border-[#2684FF]"
                />
              </Field>
              <Field label="Phone" id="phone">
                <Input
                  id="phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  disabled={isDisabled}
                  className="h-9 rounded-[3px] border-[#DFE1E6] bg-white text-[13px] focus-visible:border-[#2684FF]"
                />
              </Field>
              <Field label="Date of birth" id="dateOfBirth">
                <Input
                  id="dateOfBirth"
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(e) => updateField("dateOfBirth", e.target.value)}
                  disabled={isDisabled}
                  className="h-9 rounded-[3px] border-[#DFE1E6] bg-white text-[13px] focus-visible:border-[#2684FF]"
                />
              </Field>
            </CardContent>
          </Card>

          {/* Regional & Account */}
          <Card className="rounded-[4px] border-[#DFE1E6] bg-white shadow-none">
            <CardHeader className="border-b border-[#EBECF0] px-6 py-4">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-[#0052CC]" />
                <CardTitle className="text-[15px] font-semibold text-[#172B4D]">
                  Regional & account
                </CardTitle>
              </div>
              <CardDescription className="text-xs text-[#5E6C84]">
                Controls timestamps, date formatting, and sign-in identity.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 p-6">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Time zone" id="timezone">
                  <Input
                    id="timezone"
                    value={form.timezone}
                    onChange={(e) => updateField("timezone", e.target.value)}
                    placeholder="e.g. Asia/Ho_Chi_Minh"
                    disabled={isDisabled}
                    className="h-9 rounded-[3px] border-[#DFE1E6] bg-white text-[13px] focus-visible:border-[#2684FF]"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {TIMEZONE_PRESETS.map((tz) => (
                      <button
                        key={tz}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => updateField("timezone", tz)}
                        className={cn(
                          "cursor-pointer rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] transition-colors",
                          form.timezone === tz
                            ? "border-[#0052CC] bg-[#DEEBFF] font-semibold text-[#0052CC]"
                            : "border-[#DFE1E6] bg-[#F4F5F7] text-[#5E6C84] hover:text-[#172B4D]",
                        )}
                      >
                        {tz}
                      </button>
                    ))}
                  </div>
                </Field>

                <Field label="Locale" id="locale">
                  <Input
                    id="locale"
                    value={form.locale}
                    onChange={(e) => updateField("locale", e.target.value)}
                    placeholder="e.g. vi-VN or en-US"
                    disabled={isDisabled}
                    className="h-9 rounded-[3px] border-[#DFE1E6] bg-white text-[13px] focus-visible:border-[#2684FF]"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {LOCALE_PRESETS.map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => updateField("locale", loc)}
                        className={cn(
                          "cursor-pointer rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] transition-colors",
                          form.locale === loc
                            ? "border-[#0052CC] bg-[#DEEBFF] font-semibold text-[#0052CC]"
                            : "border-[#DFE1E6] bg-[#F4F5F7] text-[#5E6C84] hover:text-[#172B4D]",
                        )}
                      >
                        {loc}
                      </button>
                    ))}
                  </div>
                </Field>
              </div>

              <Separator className="bg-[#EBECF0]" />

              <Field label="Email address (read-only)" id="email">
                <div className="relative max-w-md">
                  <AtSign className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#5E6C84]" />
                  <Input
                    id="email"
                    value={profile.email}
                    disabled
                    readOnly
                    className="h-9 rounded-[3px] border-[#DFE1E6] bg-[#F4F5F7] pl-8 text-[13px] text-[#5E6C84]"
                  />
                </div>
              </Field>

              {!loading && !profile.id && (
                <p className="text-xs font-medium text-[#974F0C]">
                  Your account details are not available. Reload the page to try
                  again.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Sticky Action Bar */}
          <Card className="sticky bottom-3 z-10 rounded-[4px] border-[#DFE1E6] bg-white/95 shadow-sm backdrop-blur">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <p className="text-xs text-[#5E6C84]">
                {isDirty ? (
                  <span className="font-semibold text-[#974F0C]">
                    You have unsaved profile changes.
                  </span>
                ) : (
                  "All profile changes are saved."
                )}
              </p>

              <div className="flex items-center gap-2">
                {isDirty && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={discardChanges}
                    disabled={saving}
                    className="h-8 gap-1.5 rounded-[3px] border-[#DFE1E6] text-xs text-[#42526E]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Discard
                  </Button>
                )}
                <Button
                  type="submit"
                  size="sm"
                  disabled={!isDirty || saving || loading || !profile.id}
                  className="h-8 gap-1.5 rounded-[3px] bg-[#0052CC] px-4 text-xs font-semibold text-white hover:bg-[#0747A6]"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  id,
  children,
}: {
  label: string;
  id: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-semibold text-[#172B4D]"
      >
        {label}
      </label>
      {children}
    </div>
  );
}
