"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";

export interface TemplateOption {
  id: string;
  title: string;
  description: string;
  accentBg: string;
  secondaryBg: string;
}

const TEMPLATES: TemplateOption[] = [
  {
    id: "kanban",
    title: "Kanban",
    description:
      "Manage design projects effectively, visualize tasks, and see team workload.",
    accentBg: "bg-[#f5cd47]",
    secondaryBg: "bg-[#9f8fef]",
  },
  {
    id: "web-design-process",
    title: "Web design process",
    description:
      "Build web pages plus keep designers and developers on the same page.",
    accentBg: "bg-[#82b536]",
    secondaryBg: "bg-[#f5cd47]",
  },
  {
    id: "scrum",
    title: "Scrum",
    description:
      "Plan, prioritize, and schedule sprints using the Scrum framework.",
    accentBg: "bg-[#9f8fef]",
    secondaryBg: "bg-[#f5cd47]",
  },
];

interface TemplateSelectStepProps {
  defaultTemplateId?: string;
  workTypeLabel?: string;
  onBack?: () => void;
  onContinue: (templateId: string) => void;
}

export function TemplateSelectStep({
  defaultTemplateId = "web-design-process",
  workTypeLabel = "Design",
  onBack,
  onContinue,
}: TemplateSelectStepProps) {
  const [selectedId, setSelectedId] = React.useState(defaultTemplateId);

  React.useEffect(() => {
    setSelectedId(defaultTemplateId);
  }, [defaultTemplateId]);

  return (
    <div className="flex w-full max-w-[840px] flex-col items-center">
      <span className="text-[11px] font-semibold text-[#626f86]">3 / 4</span>
      <h1 className="mt-1 text-center text-xl font-semibold tracking-tight text-[#172b4d]">
        Select a template to get started
      </h1>
      <p className="mt-1.5 max-w-[520px] text-center text-xs leading-5 text-[#44546f]">
        You can always change this later. Selecting a template won&apos;t limit
        what you can do.
      </p>

      <div className="mt-7 w-full rounded-[10px] border border-[#dcdfe4] bg-[#f7f8f9] p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#dcdfe4] pb-3.5">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#e9f2ff]">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#0c66e4]" />
            </span>
            <span className="text-xs font-semibold text-[#172b4d]">
              Recommended for {workTypeLabel}
            </span>
          </div>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#9f8fef]" />
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#60c6a8]" />
            <span className="h-2.5 w-2.5 rotate-45 bg-[#f5cd47]" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {TEMPLATES.map((tpl) => {
            const active = selectedId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedId(tpl.id)}
                className={`group flex cursor-pointer flex-col rounded-[8px] border bg-white p-4 text-left transition-all ${
                  active
                    ? "border-[#0c66e4] ring-1 ring-[#0c66e4] shadow-[0_6px_18px_rgba(12,102,228,0.12)]"
                    : "border-[#dcdfe4] hover:border-[#8590a2] hover:bg-[#fcfcfd]"
                }`}
              >
                <div className="relative mb-4 flex h-32 w-full items-center justify-center overflow-hidden rounded-[6px] border border-[#f1f2f4] bg-[#f7f8f9]">
                  <div
                    className={`absolute h-20 w-24 -rotate-12 rounded-[4px] opacity-85 ${tpl.accentBg}`}
                  />
                  <div
                    className={`absolute h-20 w-24 rotate-12 rounded-[4px] opacity-75 ${tpl.secondaryBg}`}
                  />
                  <div className="relative z-10 w-36 rounded-[6px] border border-[#dcdfe4] bg-white p-2.5 shadow-xs">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="h-2 w-14 rounded bg-[#626f86]/35" />
                      <span className="h-2 w-2 rounded-full bg-[#0c66e4]" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-2 w-full rounded bg-[#f1f2f4]" />
                      <div className="h-2 w-4/5 rounded bg-[#f1f2f4]" />
                      <div className="h-2 w-3/5 rounded bg-[#f1f2f4]" />
                    </div>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#172b4d]">
                    {tpl.title}
                  </h3>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                      active
                        ? "border-[#0c66e4] bg-[#0c66e4] text-white"
                        : "border-[#dcdfe4] bg-white text-transparent group-hover:border-[#8590a2]"
                    }`}
                  >
                    <Check className="h-3 w-3 stroke-[2.5]" />
                  </span>
                </div>

                <p className="mt-1.5 text-xs leading-5 text-[#44546f]">
                  {tpl.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex w-full items-center justify-between gap-3">
        {onBack ? (
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            className="h-10 cursor-pointer rounded-[8px] border-[#dcdfe4] px-4 text-xs font-semibold text-[#172b4d] hover:bg-[#f7f8f9]"
          >
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
            Back
          </Button>
        ) : (
          <div />
        )}

        <Button
          type="button"
          onClick={() => onContinue(selectedId)}
          className="h-10 cursor-pointer rounded-[8px] bg-[#0c66e4] px-5 text-xs font-semibold text-white hover:bg-[#0055cc]"
        >
          Continue
          <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
