"use client";

import {
  BarChart3,
  Briefcase,
  Check,
  Code2,
  Cpu,
  Headphones,
  Layers,
  Megaphone,
  Palette,
  Scale,
  Settings,
  TrendingUp,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

const WORK_TYPES: {
  label: string;
  icon: LucideIcon;
}[] = [
  { label: "Software development", icon: Code2 },
  { label: "Product management", icon: Layers },
  { label: "Marketing", icon: Megaphone },
  { label: "Design", icon: Palette },
  { label: "Project management", icon: Briefcase },
  { label: "Operations", icon: Settings },
  { label: "IT support", icon: Wrench },
  { label: "Human resources", icon: Users },
  { label: "Customer service", icon: Headphones },
  { label: "Legal", icon: Scale },
  { label: "Finance", icon: BarChart3 },
  { label: "Sales", icon: TrendingUp },
  { label: "Data science", icon: Cpu },
  { label: "Other", icon: Layers },
];

interface WorkTypeStepProps {
  selected?: string;
  onSelect: (workType: string) => void;
}

export function WorkTypeStep({ selected, onSelect }: WorkTypeStepProps) {
  return (
    <div className="flex w-full max-w-[700px] flex-col items-center">
      <span className="text-[11px] font-semibold text-[#626f86]">2 / 4</span>
      <h1 className="mt-1 text-center text-xl font-semibold tracking-tight text-[#172b4d]">
        What kind of work do you do?
      </h1>
      <p className="mt-1.5 max-w-[460px] text-center text-xs leading-5 text-[#44546f]">
        This helps us suggest templates that help your team do their best work.
      </p>

      <div className="mt-7 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
        {WORK_TYPES.map(({ label, icon: Icon }) => {
          const active = selected === label;
          return (
            <button
              key={label}
              type="button"
              onClick={() => onSelect(label)}
              className={`group flex h-12 cursor-pointer items-center justify-between rounded-[8px] border px-4 text-left text-xs font-semibold transition-colors ${
                active
                  ? "border-[#0c66e4] bg-[#e9f2ff] text-[#0c66e4]"
                  : "border-[#dcdfe4] bg-white text-[#172b4d] hover:border-[#8590a2] hover:bg-[#f7f8f9]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border transition-colors ${
                    active
                      ? "border-[#0c66e4]/30 bg-white text-[#0c66e4]"
                      : "border-[#dcdfe4] bg-[#f7f8f9] text-[#44546f] group-hover:bg-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="truncate">{label}</span>
              </span>

              {active && (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0c66e4] text-white">
                  <Check className="h-3 w-3 stroke-[2.5]" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
