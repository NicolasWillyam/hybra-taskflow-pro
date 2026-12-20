import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[3px] border border-transparent bg-clip-padding text-[13px] font-semibold whitespace-nowrap transition-colors outline-none select-none focus-visible:border-[#2684FF] focus-visible:ring-2 focus-visible:ring-[#2684FF]/30 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-55 aria-invalid:border-red-600 aria-invalid:ring-2 aria-invalid:ring-red-600/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-[#0052CC] text-white shadow-2xs hover:bg-[#0747A6] active:bg-[#003884] aria-expanded:bg-[#0747A6]",
        outline:
          "border-slate-300 bg-white text-slate-800 hover:bg-[#F4F5F7] hover:text-slate-900 aria-expanded:bg-[#E9F2FF] aria-expanded:text-[#0052CC]",
        secondary:
          "bg-[#EBECF0] text-slate-800 hover:bg-[#DFE1E6] aria-expanded:bg-[#E9F2FF] aria-expanded:text-[#0052CC]",
        ghost:
          "text-slate-700 hover:bg-[#F4F5F7] hover:text-slate-900 aria-expanded:bg-[#E9F2FF] aria-expanded:text-[#0052CC]",
        destructive:
          "bg-[#DE350B] text-white shadow-2xs hover:bg-[#BF2600] focus-visible:border-[#DE350B] focus-visible:ring-[#DE350B]/30",
        link: "h-auto rounded-none border-none px-0 font-medium text-[#0052CC] underline-offset-4 hover:text-[#0747A6] hover:underline",
      },
      size: {
        default:
          "h-8 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-6 gap-1 rounded-[3px] px-2 text-[11px] has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[3px] px-2.5 text-xs has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-4 text-[13px] has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-8",
        "icon-xs": "size-6 rounded-[3px] [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7 rounded-[3px]",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
