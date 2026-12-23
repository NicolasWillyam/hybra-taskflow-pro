"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Layers,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { container } from "@/infrastructure/config/container";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { BrandLogo } from "./BrandLogo";
import { safeAuthErrorMessage } from "@/infrastructure/http/safe-error-message";

interface AccountDetailsStepProps {
  email: string;
  registrationTicket?: string;
  defaultFullName?: string;
  onBack?: () => void;
  onComplete?: (payload: {
    fullName: string;
    username: string;
    password: string;
  }) => void | Promise<void>;
}

const STEPS = [
  {
    key: "email",
    title: "Your details",
    description: "Provide your work email address",
    icon: Mail,
  },
  {
    key: "verify",
    title: "Verify your email",
    description: "Enter your verification code",
    icon: ShieldCheck,
  },
  {
    key: "account",
    title: "Create your account",
    description: "Set up your profile & password",
    icon: KeyRound,
  },
  {
    key: "site",
    title: "Create your site",
    description: "Choose a site URL & start in HYBRA",
    icon: Globe,
  },
] as const;

function toValidUsername(value: string, fallbackEmail: string): string {
  const base = (value || fallbackEmail.split("@")[0] || "user")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");

  const normalized =
    base.length < 3 ? `${base}_user`.slice(0, 3) : base.slice(0, 30);
  return normalized.length >= 3 ? normalized : "user_account";
}

export function AccountDetailsStep({
  email,
  registrationTicket = "",
  defaultFullName = "",
  onBack,
  onComplete,
}: AccountDetailsStepProps) {
  const [fullName, setFullName] = React.useState(defaultFullName);
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const submittingRef = React.useRef(false);

  const activeStepIndex = 2;

  const strengthScore = React.useMemo(() => {
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return Math.min(score, 5);
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    if (!trimmedName || password.length < 8 || submittingRef.current) {
      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
      }
      return;
    }

    if (!registrationTicket.trim()) {
      setError("Missing registration ticket. Please verify OTP again.");
      return;
    }

    const username = toValidUsername(trimmedName, email);

    submittingRef.current = true;
    setSubmitting(true);
    setError(null);

    try {
      await container.repositories.auth.completeRegistration({
        registrationTicket: registrationTicket.trim(),
        username,
        password,
      });
      await onComplete?.({ fullName: trimmedName, username, password });
    } catch (err) {
      setError(safeAuthErrorMessage(err, "Failed to complete registration"));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-white text-[#172b4d] lg:flex-row">
      {/* Left Sidebar Stepper */}
      <aside className="relative flex w-full flex-col justify-between overflow-hidden border-b border-[#dcdfe4] bg-[#f7f8f9] p-6 sm:p-8 lg:min-h-screen lg:w-[320px] lg:shrink-0 lg:border-r lg:border-b-0">
        <Layers
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -bottom-12 h-60 w-60 -rotate-12 text-[#e9ecef] stroke-[1.4]"
        />

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#0c66e4] text-white">
              <Layers className="h-4 w-4 stroke-[2.5]" />
            </span>
            <span className="text-xl font-bold tracking-tight text-[#172b4d]">
              HYBRA
            </span>
          </Link>

          <ol className="mt-9 space-y-1">
            {STEPS.map((item, idx) => {
              const Icon = item.icon;
              const isCompleted = idx < activeStepIndex;
              const isCurrent = idx === activeStepIndex;
              const isLast = idx === STEPS.length - 1;

              return (
                <li
                  key={item.key}
                  className="relative flex gap-3 pb-5 last:pb-0"
                >
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className={`absolute top-8 left-[15px] h-[calc(100%-18px)] w-[1.5px] ${
                        isCompleted ? "bg-[#0c66e4]" : "bg-[#dcdfe4]"
                      }`}
                    />
                  )}

                  <span
                    className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border transition-colors ${
                      isCompleted
                        ? "border-[#0c66e4] bg-[#0c66e4] text-white"
                        : isCurrent
                          ? "border-[#0c66e4] bg-white text-[#0c66e4]"
                          : "border-[#dcdfe4] bg-white text-[#8590a2]"
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-4 w-4 stroke-[2.5]" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                  </span>

                  <div className="min-w-0 pt-0.5">
                    <p
                      className={`text-xs font-semibold leading-4 ${
                        isCurrent || isCompleted
                          ? "text-[#172b4d]"
                          : "text-[#626f86]"
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-4 text-[#626f86]">
                      {item.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="relative z-10 mt-8 flex items-center justify-between border-t border-[#dcdfe4] pt-4 text-xs">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#44546f] hover:text-[#0c66e4] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          ) : (
            <Link
              href="/"
              className="inline-flex items-center gap-1 font-medium text-[#44546f] hover:text-[#0c66e4] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to home
            </Link>
          )}
          <Link
            href="/login"
            className="font-semibold text-[#0c66e4] hover:underline"
          >
            Login
          </Link>
        </div>
      </aside>

      {/* Right Main Auth Panel */}
      <main className="flex flex-1 flex-col justify-between bg-white px-6 py-10 sm:px-12">
        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center">
          <div className="flex flex-col items-center">
            <BrandLogo />

            <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#172b4d]">
              <span>Email address verified</span>
              <CheckCircle2 className="h-4 w-4 text-[#1f845a]" />
            </div>

            <h1 className="mt-4 text-center text-xl font-semibold text-[#172b4d]">
              Add your account details
            </h1>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 w-full rounded-[6px] border border-[#f87168] bg-[#ffeceb] px-3 py-2 text-xs text-[#ae2e24]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 w-full space-y-4">
            <div className="rounded-[6px] border border-[#dcdfe4] bg-[#f7f8f9] px-3 py-2">
              <span className="block text-[10px] font-bold tracking-wider text-[#626f86] uppercase">
                Email
              </span>
              <p className="mt-0.5 truncate text-xs font-semibold text-[#172b4d]">
                {email}
              </p>
            </div>

            <div>
              <label
                htmlFor="account-fullname"
                className="mb-1 block text-xs font-semibold text-[#44546f]"
              >
                Full name
              </label>
              <Input
                id="account-fullname"
                required
                placeholder="Enter full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 rounded-[6px] border-[#dcdfe4] bg-white text-sm text-[#172b4d] focus-visible:border-[#0c66e4] focus-visible:ring-1 focus-visible:ring-[#0c66e4]"
              />
            </div>

            <div>
              <label
                htmlFor="account-password"
                className="mb-1 block text-xs font-semibold text-[#44546f]"
              >
                Password
              </label>
              <div className="relative">
                <Input
                  id="account-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  placeholder="Create password (min 8 chars)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-10 rounded-[6px] border-[#dcdfe4] bg-white pr-10 text-sm text-[#172b4d] focus-visible:border-[#0c66e4] focus-visible:ring-1 focus-visible:ring-[#0c66e4]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#44546f] hover:text-[#172b4d]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>

              <div className="mt-2 grid grid-cols-5 gap-1.5">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className={`h-1 rounded-full transition-colors ${
                      idx < strengthScore ? "bg-[#0c66e4]" : "bg-[#dcdfe4]"
                    }`}
                  />
                ))}
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-[#626f86]">
              By signing up, I accept the{" "}
              <Link href="/terms" className="text-[#0c66e4] hover:underline">
                HYBRA Cloud Terms of Service
              </Link>{" "}
              and acknowledge the{" "}
              <Link href="/privacy" className="text-[#0c66e4] hover:underline">
                Privacy Policy
              </Link>
              .
            </p>

            <Button
              type="submit"
              disabled={submitting}
              className="h-10 w-full cursor-pointer rounded-[8px] bg-[#0c66e4] font-semibold text-white hover:bg-[#0055cc]"
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account...
                </span>
              ) : (
                "Continue"
              )}
            </Button>
          </form>
        </div>

        <div className="mx-auto mt-10 flex w-full max-w-[420px] flex-col items-center gap-3">
          <div className="grid w-full grid-cols-4 gap-2">
            {STEPS.map((item, idx) => (
              <span
                key={item.key}
                className={`h-1 rounded-full transition-colors ${
                  idx <= activeStepIndex ? "bg-[#0c66e4]" : "bg-[#dcdfe4]"
                }`}
              />
            ))}
          </div>
          <footer className="text-center text-[10px] font-bold tracking-[0.2em] text-[#44546f] uppercase">
            HYBRA WORKSPACE
          </footer>
        </div>
      </main>
    </div>
  );
}
