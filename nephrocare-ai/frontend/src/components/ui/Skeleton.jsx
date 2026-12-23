import { cn } from "../../utils/cn";

/** Loading placeholder with a shimmer sweep. */
export default function Skeleton({ className = "" }) {
  return <div className={cn("skeleton rounded-lg", className)} aria-hidden />;
}
