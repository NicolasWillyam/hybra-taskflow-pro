"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Globe,
  KeyRound,
  Layers,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { container } from "@/infrastructure/config/container";
import { Button } from "@/presentation/components/ui/button";
import { BrandLogo } from "./BrandLogo";
import { safeAuthErrorMessage } from "@/infrastructure/http/safe-error-message";

interface OtpVerificationStepProps {
  email: string;
  onBack?: () => void;
  onVerify?: (code: string, registrationTicket: string) => void | Promise<void>;
  onResend?: () => void | Promise<void>;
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

export function OtpVerificationStep({
  email,
  onBack,
  onVerify,
  onResend,
}: OtpVerificationStepProps) {
  const [digits, setDigits] = React.useState<string[]>([
    "",
    "",
    "",
    "",
    "",
    "",
  ]);
  const [verifying, setVerifying] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [infoMessage, setInfoMessage] = React.useState<string | null>(null);
  const verifyingRef = React.useRef(false);
  const resendingRef = React.useRef(false);
  const inputsRef = React.useRef<Array<HTMLInputElement | null>>([]);

  const activeStepIndex = 1;

  const handleChange = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    if (clean && idx < 5) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (
    idx: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ["", "", "", "", "", ""];
    pasted.split("").forEach((ch, i) => {
      next[i] = ch;
    });
    setDigits(next);
    inputsRef.current[Math.min(pasted.length, 5)]?.focus();
  };

  const code = digits.join("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length < 6 || verifyingRef.current) return;

    verifyingRef.current = true;
    setVerifying(true);
    setError(null);
    setInfoMessage(null);

    try {
      const registrationTicket =
        await container.verifyRegisterOtpUseCase.execute(email, code);
      if (!registrationTicket) {
        throw new Error("Missing registrationTicket");
      }
      await onVerify?.(code, registrationTicket);
    } catch (err) {
      setError(safeAuthErrorMessage(err, "Invalid OTP code"));
    } finally {
      verifyingRef.current = false;
      setVerifying(false);
    }
  };

  const handleResendClick = async () => {
    if (resendingRef.current || verifyingRef.current) return;

    resendingRef.current = true;
    setResending(true);
    setError(null);
    setInfoMessage(null);

    try {
      await container.resendRegisterOtpUseCase.execute(email);
      setInfoMessage("A new code has been sent to your email.");
      await onResend?.();
    } catch (err) {
      setError(safeAuthErrorMessage(err, "Failed to resend code"));
    } finally {
      resendingRef.current = false;
      setResending(false);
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
              Change email
            </button>
          ) : (
            <Link
              href="/register"
              className="inline-flex items-center gap-1 font-medium text-[#44546f] hover:text-[#0c66e4] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Change email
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
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center">
          <div className="flex flex-col items-center">
            <BrandLogo />
            <h1 className="mt-6 text-center text-xl font-semibold text-[#172b4d]">
              We&apos;ve emailed you a code
            </h1>
            <p className="mt-2 text-center text-xs text-[#44546f]">
              To complete your account setup, enter the code we&apos;ve sent to:
            </p>
            <p className="mt-0.5 text-center text-xs font-semibold text-[#172b4d]">
              {email}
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

          {infoMessage && (
            <div
              role="status"
              className="mt-4 w-full rounded-[6px] border border-[#4bce97] bg-[#dcfff1] px-3 py-2 text-xs text-[#216e4e]"
            >
              {infoMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 w-full space-y-5">
            <div className="flex items-center justify-center gap-2">
              {digits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputsRef.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  aria-label={`Verification code digit ${idx + 1}`}
                  value={digit}
                  onChange={(e) => handleChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  onPaste={handlePaste}
                  className="h-11 w-11 rounded-[6px] border border-[#8590a2] bg-white text-center text-base font-semibold text-[#172b4d] focus:border-[#0c66e4] focus:outline-none focus:ring-2 focus:ring-[#0c66e4]/20"
                />
              ))}
            </div>

            <Button
              type="submit"
              disabled={code.length < 6 || verifying}
              className="h-10 w-full cursor-pointer rounded-[8px] bg-[#0c66e4] font-semibold text-white hover:bg-[#0055cc]"
            >
              {verifying ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </span>
              ) : (
                "Verify"
              )}
            </Button>
          </form>

          <button
            type="button"
            disabled={resending || verifying}
            onClick={handleResendClick}
            className="mt-4 cursor-pointer text-center text-xs font-medium text-[#0c66e4] hover:underline disabled:cursor-not-allowed disabled:text-[#626f86] disabled:no-underline"
          >
            {resending
              ? "Resending..."
              : "Didn't receive an email? Resend email"}
          </button>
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
