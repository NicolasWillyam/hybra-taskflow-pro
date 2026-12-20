import * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-[3px] border border-slate-300 bg-white px-2.5 py-1.5 text-[13px] text-slate-900 transition-colors outline-none",
        "placeholder:text-slate-400",
        "hover:border-slate-400 hover:bg-[#FAFBFC]",
        "focus-visible:border-[#2684FF] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#2684FF]/25",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 disabled:opacity-70",
        "aria-invalid:border-red-600 aria-invalid:ring-2 aria-invalid:ring-red-600/20",
        "file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-xs file:font-medium file:text-slate-700",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
