"use client";

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "group/tabs flex gap-4 data-horizontal:flex-col",
        className,
      )}
      {...props}
    />
  );
}

const tabsListVariants = cva(
  "group/tabs-list relative inline-flex w-fit items-center text-[#5E6C84] dark:text-slate-400",
  {
    variants: {
      variant: {
        default:
          "gap-6 border-b border-[#DFE1E6] bg-transparent p-0 group-data-horizontal/tabs:h-10 group-data-horizontal/tabs:w-full group-data-horizontal/tabs:justify-start group-data-vertical/tabs:h-fit group-data-vertical/tabs:w-52 group-data-vertical/tabs:flex-col group-data-vertical/tabs:border-r group-data-vertical/tabs:border-b-0 group-data-vertical/tabs:pr-2 dark:border-slate-800",
        line: "gap-5 border-b border-[#DFE1E6] bg-transparent p-0 group-data-horizontal/tabs:h-9 group-data-horizontal/tabs:w-full group-data-horizontal/tabs:justify-start group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col dark:border-slate-800",
        pill: "gap-1 rounded-[3px] bg-[#F4F5F7] p-1 group-data-horizontal/tabs:h-9 group-data-vertical/tabs:flex-col dark:bg-slate-800/70",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function TabsList({
  className,
  variant = "default",
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  );
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 text-[13px] font-medium whitespace-nowrap text-[#5E6C84] transition-colors duration-150 select-none",
        "hover:text-[#172B4D] dark:text-slate-400 dark:hover:text-slate-100",
        "focus-visible:z-10 focus-visible:rounded-[3px] focus-visible:ring-2 focus-visible:ring-[#2684FF] focus-visible:outline-none",
        "disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45",
        "group-data-horizontal/tabs:h-full group-data-horizontal/tabs:px-0.5 group-data-horizontal/tabs:py-2",
        "group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start group-data-vertical/tabs:rounded-[3px] group-data-vertical/tabs:px-3 group-data-vertical/tabs:py-2",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        // Active state (Base UI data-active & aria-selected)
        "data-active:font-semibold data-active:text-[#0052CC] aria-selected:font-semibold aria-selected:text-[#0052CC] dark:data-active:text-[#579DFF] dark:aria-selected:text-[#579DFF]",
        // Pill variant overrides
        "group-data-[variant=pill]/tabs-list:h-7 group-data-[variant=pill]/tabs-list:rounded-[3px] group-data-[variant=pill]/tabs-list:px-2.5 group-data-[variant=pill]/tabs-list:py-1 group-data-[variant=pill]/tabs-list:data-active:bg-white group-data-[variant=pill]/tabs-list:data-active:text-[#0052CC] group-data-[variant=pill]/tabs-list:data-active:shadow-[0_1px_1px_rgba(9,30,66,0.12)] dark:group-data-[variant=pill]/tabs-list:data-active:bg-slate-900",
        // Jira underline / left-indicator bar
        "after:pointer-events-none after:absolute after:rounded-full after:bg-[#0052CC] after:opacity-0 after:transition-all after:duration-150 dark:after:bg-[#579DFF]",
        "group-data-horizontal/tabs:after:inset-x-0 group-data-horizontal/tabs:after:-bottom-px group-data-horizontal/tabs:after:h-[2.5px] group-data-horizontal/tabs:after:scale-x-75",
        "group-data-vertical/tabs:after:inset-y-1 group-data-vertical/tabs:after:-left-0.5 group-data-vertical/tabs:after:w-[3px] group-data-vertical/tabs:after:scale-y-75",
        "group-data-[variant=pill]/tabs-list:after:hidden",
        "data-active:after:scale-x-100 data-active:after:scale-y-100 data-active:after:opacity-100 aria-selected:after:scale-x-100 aria-selected:after:scale-y-100 aria-selected:after:opacity-100",
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn(
        "flex-1 text-[13px] text-[#172B4D] outline-none dark:text-slate-200",
        className,
      )}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants };
