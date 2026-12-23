"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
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
import { safeAuthErrorMessage } from "@/infrastructure/http/safe-error-message";

export type SignupFlowStep = "email" | "verify" | "account" | "site";

interface SignupFormViewProps {
  defaultEmail?: string;
  currentStep?: SignupFlowStep;
  onSubmitEmail?: (email: string) => void | Promise<void>;
}

const STEPS: {
  key: SignupFlowStep;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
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
];

export function SignupFormView({
  defaultEmail = "",
  currentStep = "email",
  onSubmitEmail,
}: SignupFormViewProps) {
  const [email, setEmail] = React.useState(defaultEmail);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const submittingRef = React.useRef(false);
  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const activeStepIndex = Math.max(
    0,
    STEPS.findIndex((item) => item.key === currentStep),
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !isValidEmail || submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);
    setError(null);

    try {
      await container.requestRegisterOtpUseCase.execute(trimmedEmail);
      await onSubmitEmail?.(trimmedEmail);
    } catch (err) {
      setError(safeAuthErrorMessage(err, "Failed to send OTP"));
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
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-medium text-[#44546f] hover:text-[#0c66e4] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to home
          </Link>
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
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#0c66e4] text-white">
                <Layers className="h-4 w-4 stroke-[2.5]" />
              </span>
              <span className="text-2xl font-bold tracking-tight text-[#172b4d]">
                HYBRA
              </span>
            </div>

            <h1 className="mt-6 text-center text-base font-semibold text-[#172b4d]">
              Get started with HYBRA
            </h1>
            <p className="mt-1 text-center text-xs text-[#44546f]">
              It&apos;s free for up to 10 users - no credit card needed.
            </p>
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
            <div>
              <label
                htmlFor="work-email"
                className="mb-1 block text-xs font-semibold text-[#44546f]"
              >
                Work Email
              </label>
              <div className="relative">
                <Input
                  id="work-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className={
                    isValidEmail
                      ? "h-11 rounded-[6px] border-2 border-[#1f845a] bg-white pr-10 text-sm text-[#172b4d] focus:border-[#1f845a] focus:ring-0"
                      : "h-11 rounded-[6px] border-[#dcdfe4] bg-white pr-10 text-sm text-[#172b4d] focus-visible:border-[#0c66e4] focus-visible:ring-1 focus-visible:ring-[#0c66e4]"
                  }
                />
                {isValidEmail && (
                  <CheckCircle2 className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#1f845a]" />
                )}
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#626f86]">
                Find teammates, plus keep work and life separate by using your
                work email.
              </p>
            </div>

            <p className="text-[11px] leading-relaxed text-[#626f86]">
              By signing up, I accept the{" "}
              <Link href="/terms" className="text-[#0c66e4] hover:underline">
                HYBRA Customer Agreement
              </Link>
              , which incorporates by reference the{" "}
              <Link href="/terms" className="text-[#0c66e4] hover:underline">
                Product-Specific Terms
              </Link>
              , and acknowledge the{" "}
              <Link href="/privacy" className="text-[#0c66e4] hover:underline">
                Privacy Policy
              </Link>
              .
            </p>

            <Button
              type="submit"
              disabled={!isValidEmail || submitting}
              className="h-10 w-full rounded-[8px] bg-[#0c66e4] font-semibold text-white hover:bg-[#0055cc] cursor-pointer"
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending code...
                </span>
              ) : (
                "Sign up"
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-[#44546f]">
            Already have HYBRA?{" "}
            <Link
              href="/login"
              className="font-medium text-[#0c66e4] hover:underline"
            >
              Login
            </Link>
          </p>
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
          <footer className="flex items-center justify-center gap-1.5 text-[11px] font-bold tracking-[0.2em] text-[#44546f] uppercase">
            <Layers className="h-3.5 w-3.5 text-[#0c66e4]" />
            <span>HYBRA</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
