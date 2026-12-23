"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  Lock,
  Mail,
  Sparkles,
} from "lucide-react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { safeAuthErrorMessage } from "@/infrastructure/http/safe-error-message";

interface LoginViewProps {
  defaultEmail?: string;
  onLoginSubmit: (payload: {
    email: string;
    password: string;
  }) => Promise<void>;
}

const STEPS = [
  {
    key: "email" as const,
    title: "Your email",
    description: "Enter your account email",
    icon: Mail,
  },
  {
    key: "password" as const,
    title: "Verify password",
    description: "Enter your password to log in",
    icon: KeyRound,
  },
  {
    key: "security" as const,
    title: "Session protection",
    description: "Safe error handling & auth check",
    icon: Lock,
  },
  {
    key: "workspace" as const,
    title: "Welcome to HYBRA",
    description: "Continue to your workspace",
    icon: Sparkles,
  },
];

export function LoginView({
  defaultEmail = "",
  onLoginSubmit,
}: LoginViewProps) {
  const [step, setStep] = React.useState<"email" | "password">(
    defaultEmail ? "password" : "email",
  );
  const [email, setEmail] = React.useState(defaultEmail);
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const activeStepIndex = step === "email" ? 0 : 1;

  const handleContinueEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) return;
    setStep("password");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) return;

    setLoading(true);
    try {
      await onLoginSubmit({ email: email.trim(), password });
    } catch (err) {
      setError(safeAuthErrorMessage(err, "Đăng nhập thất bại"));
    } finally {
      setLoading(false);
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
            href="/register"
            className="font-semibold text-[#0c66e4] hover:underline"
          >
            Sign up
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
              Log in to your account
            </h1>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 w-full rounded-[6px] border border-[#f87168] bg-[#fff5f5] px-3 py-2 text-xs text-[#c9372c]"
            >
              {error}
            </div>
          )}

          {step === "email" ? (
            <form
              onSubmit={handleContinueEmail}
              className="mt-6 w-full space-y-4"
            >
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1 block text-xs font-semibold text-[#44546f]"
                >
                  Email
                </label>
                <Input
                  id="login-email"
                  type="email"
                  required
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 rounded-[6px] border-[#dcdfe4] bg-white text-sm text-[#172b4d] focus-visible:border-[#0c66e4] focus-visible:ring-1 focus-visible:ring-[#0c66e4]"
                />
              </div>

              <Button
                type="submit"
                className="h-10 w-full rounded-[8px] bg-[#0c66e4] font-semibold text-white hover:bg-[#0055cc] cursor-pointer"
              >
                Continue
              </Button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="mt-6 w-full space-y-4">
              <div className="flex items-center justify-between rounded-[6px] border border-[#dcdfe4] bg-[#f7f8f9] px-3 py-2.5">
                <div className="min-w-0">
                  <span className="block text-[10px] font-bold tracking-wider text-[#626f86] uppercase">
                    Email
                  </span>
                  <span className="block truncate text-xs font-semibold text-[#172b4d]">
                    {email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPassword("");
                    setError(null);
                    setStep("email");
                  }}
                  className="ml-3 shrink-0 text-xs font-semibold text-[#0c66e4] hover:underline cursor-pointer"
                >
                  Edit
                </button>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1 block text-xs font-semibold text-[#44546f]"
                >
                  Password
                </label>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoFocus
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-10 rounded-[6px] border-[#dcdfe4] bg-white pr-10 text-sm text-[#172b4d] focus-visible:border-[#0c66e4] focus-visible:ring-1 focus-visible:ring-[#0c66e4]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-[#44546f] hover:text-[#172b4d] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <Link
                  href="/forgot-password"
                  className="font-medium text-[#0c66e4] hover:underline"
                >
                  Can&apos;t log in?
                </Link>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="h-10 w-full rounded-[8px] bg-[#0c66e4] font-semibold text-white hover:bg-[#0055cc] cursor-pointer"
              >
                {loading ? "Logging in..." : "Log in"}
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-[#44546f]">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-medium text-[#0c66e4] hover:underline"
            >
              Sign up for an account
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
