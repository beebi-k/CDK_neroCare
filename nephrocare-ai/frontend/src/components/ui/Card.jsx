import { cn } from "../../utils/cn";

export default function Card({ title, subtitle, actions, children, className = "", padded = true }) {
  return (
    <section className={cn("rounded-xl border border-slate-200 bg-surface shadow-soft ", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div>
            {title && <h2 className="text-[15px] font-medium text-slate-900">{title}</h2>}
            {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={padded ? "p-5" : ""}>{children}</div>
    </section>
  );
}
