import { cva } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "../../utils/cn";

/** shadcn/ui-style button: variants are declared once with class-variance-authority. */
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
        secondary: "border border-slate-300 bg-surface text-slate-800 hover:bg-slate-100",
        danger: "bg-[#b91c1c] text-white hover:bg-[#991b1b]",
        ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
        success: "bg-[#047857] text-white hover:bg-[#065f46]",
        outline: "border border-slate-300 text-slate-800 hover:bg-slate-100",
      },
      size: { sm: "px-3 py-1.5 text-sm", md: "px-4 py-2.5 text-sm", lg: "px-6 py-3 text-base", icon: "h-9 w-9 p-0" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

export default function Button({
  variant, size, loading = false, icon: Icon, children, className = "", type = "button", disabled, ...props
}) {
  return (
    <button type={type} disabled={disabled || loading} className={cn(buttonVariants({ variant, size }), className)} {...props}>
      {loading ? <Loader2 size={16} className="animate-spin" aria-hidden /> : Icon ? <Icon size={16} aria-hidden /> : null}
      {children}
    </button>
  );
}
