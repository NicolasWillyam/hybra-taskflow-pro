"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Check, Layers } from "lucide-react";
import {
  ONBOARDING_STEPS,
  type OnboardingStep,
} from "@/presentation/components/onboarding/onboarding.types";

interface OnboardingShellProps {
  step: OnboardingStep;
  children: React.ReactNode;
}

export function OnboardingShell({ step, children }: OnboardingShellProps) {
  const activeStepIndex = Math.max(
    0,
    ONBOARDING_STEPS.findIndex((item) => item.key === step),
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-white text-[#172b4d] lg:flex-row">
      <aside className="relative flex w-full flex-col justify-between overflow-hidden border-b border-[#dcdfe4] bg-[#f7f8f9] p-6 sm:p-8 lg:min-h-screen lg:w-[300px] lg:shrink-0 lg:border-r lg:border-b-0">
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
              H-Pro
            </span>
          </Link>

          <ol className="mt-9 space-y-1">
            {ONBOARDING_STEPS.map((item, idx) => {
              const Icon = item.icon;
              const isCompleted = idx < activeStepIndex;
              const isCurrent = idx === activeStepIndex;
              const isLast = idx === ONBOARDING_STEPS.length - 1;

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
          <span className="font-semibold text-[#626f86]">
            {activeStepIndex + 1} / {ONBOARDING_STEPS.length}
          </span>
        </div>
      </aside>

      <main className="flex flex-1 flex-col justify-between bg-white">
        {children}

        <div className="flex flex-col items-center gap-2.5 border-t border-[#f1f2f4] bg-white px-6 py-4">
          <div className="grid w-full max-w-[420px] grid-cols-4 gap-2">
            {ONBOARDING_STEPS.map((item, idx) => (
              <span
                key={item.key}
                className={`h-1 rounded-full transition-colors ${
                  idx <= activeStepIndex ? "bg-[#0c66e4]" : "bg-[#dcdfe4]"
                }`}
              />
            ))}
          </div>
          <footer className="flex items-center justify-center gap-1.5 text-[10px] font-bold tracking-[0.2em] text-[#44546f] uppercase">
            <Layers className="h-3 w-3 text-[#0c66e4]" />
            <span>H-PRO</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
