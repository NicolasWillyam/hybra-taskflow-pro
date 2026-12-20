"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, EyeOff, Layers } from "lucide-react";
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
    <div className="flex min-h-screen flex-col justify-between bg-white px-4 pt-12 pb-8 text-[#172b4d]">
      <div className="mx-auto flex w-full max-w-[380px] flex-col items-center">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#0c66e4] text-white">
            <Layers className="h-4 w-4 stroke-[2.5]" />
          </span>
          <span className="text-2xl font-bold tracking-tight text-[#172b4d]">
            H-Pro
          </span>
        </div>

        <h1 className="mt-6 text-center text-base font-semibold text-[#172b4d]">
          Log in to your account
        </h1>

        {error && (
          <div className="mt-4 w-full rounded-[3px] border border-[#f87168] bg-[#fff5f5] px-3 py-2 text-xs text-[#c9372c]">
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
              />
            </div>

            <Button type="submit" className="h-10 w-full font-semibold">
              Continue
            </Button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="mt-6 w-full space-y-4">
            <div className="flex items-center justify-between rounded-[3px] border border-[#dcdfe4] bg-[#f7f8f9] px-3 py-2.5">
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
                  className="pr-10"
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
              className="h-10 w-full font-semibold"
            >
              {loading ? "Logging in..." : "Log in"}
            </Button>
          </form>
        )}

        <p className="mt-6 text-xs text-[#44546f]">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-medium text-[#0c66e4] hover:underline"
          >
            Sign up for an account
          </Link>
        </p>
      </div>

      <footer className="mt-12 flex items-center justify-center gap-1.5 text-[11px] font-bold tracking-[0.2em] text-[#44546f] uppercase">
        <Layers className="h-3.5 w-3.5 text-[#0c66e4]" />
        <span>H-PRO</span>
      </footer>
    </div>
  );
}
