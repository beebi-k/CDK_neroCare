import { cn } from "../../utils/cn";

export default function LoadingSpinner({ label = "Loading…", fullScreen = false }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 text-slate-500", fullScreen ? "min-h-screen" : "py-12")} role="status">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700" aria-hidden />
      <span className="text-sm">{label}</span>
    </div>
  );
}
