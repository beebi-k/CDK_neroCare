import { forwardRef, useId } from "react";
import { cn } from "../../utils/cn";

const base =
  "block w-full rounded-md border bg-surface px-3 py-2.5 text-sm text-slate-900 transition-colors placeholder:text-slate-400 focus:outline-none focus:ring-1 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-70";

const Input = forwardRef(function Input(
  { label, error, hint, unit, as = "input", className = "", required, id, ...props }, ref
) {
  const autoId = useId();
  const inputId = id || autoId;
  const Tag = as;
  const ring = error ? "border-red-500 focus:ring-red-500" : "border-slate-300 hover:border-slate-400 focus:border-brand-600 focus:ring-brand-600";
  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label} {required && <span className="text-red-500" aria-hidden>*</span>}
        </label>
      )}
      <div className="relative">
        <Tag
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined}
          className={cn(base, ring, unit && "pr-20")}
          {...props}
        />
        {unit && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center font-mono text-xs text-slate-500">{unit}</span>
        )}
      </div>
      {error ? (
        <p id={`${inputId}-err`} role="alert" className="mt-1 text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="mt-1 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
});

export default Input;
