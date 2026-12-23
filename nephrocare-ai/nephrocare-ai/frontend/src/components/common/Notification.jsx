import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import useNotifications from "../../hooks/useNotifications";
import { cn } from "../../utils/cn";

const STYLES = {
  success: { cls: "border-emerald-200 bg-emerald-50 text-emerald-900", icon: CheckCircle2 },
  error: { cls: "border-red-200 bg-red-50 text-red-900", icon: XCircle },
  info: { cls: "border-sky-200 bg-sky-50 text-sky-900", icon: Info },
};

/** Toast stack - rendered once in App.jsx */
export default function Notification() {
  const { notifications, dismiss } = useNotifications();
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[80] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2" aria-live="polite">
      {notifications.map((n) => {
        const { cls, icon: Icon } = STYLES[n.type] || STYLES.info;
        return (
          <div
            key={n.id}
            className={cn("pointer-events-auto flex items-start gap-3 rounded-lg border p-3 text-sm animate-in fade-in-0 slide-in-from-right-8 duration-300", cls)}
            role="status"
          >
            <Icon size={18} className="mt-0.5 shrink-0" aria-hidden />
            <p className="flex-1">{n.message}</p>
            <button onClick={() => dismiss(n.id)} aria-label="Dismiss notification" className="opacity-60 transition hover:opacity-100">
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
