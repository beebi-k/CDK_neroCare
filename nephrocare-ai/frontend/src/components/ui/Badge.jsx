import { cva } from "class-variance-authority";
import { cn } from "../../utils/cn";

/** Quiet status: a small coloured dot and neutral text on a hairline pill. Colour is never the only signal; the label is always text. */
const DOT = {
  slate: "bg-slate-400", green: "bg-emerald-600", amber: "bg-amber-500", red: "bg-red-600", blue: "bg-sky-600", brand: "bg-brand-600",
};
const badgeVariants = cva("inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-surface px-2 py-0.5 text-xs font-medium text-slate-700");

export default function Badge({ color = "slate", children, className = "" }) {
  return (
    <span className={cn(badgeVariants(), className)}>
      <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", DOT[color] || DOT.slate)} />
      {children}
    </span>
  );
}
