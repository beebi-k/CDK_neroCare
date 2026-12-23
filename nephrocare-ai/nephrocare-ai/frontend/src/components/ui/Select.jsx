import { forwardRef, useId } from "react";
import { cn } from "../../utils/cn";

const Select = forwardRef(function Select(
  { label, error, options = [], placeholder, className = "", required, id, ...props }, ref
) {
  const autoId = useId();
  const selectId = id || autoId;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={selectId} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label} {required && <span className="text-red-500" aria-hidden>*</span>}
        </label>
      )}
      <select
        ref={ref}
        id={selectId}
        required={required}
        aria-invalid={!!error}
        className={cn(
          "block w-full rounded-md border bg-surface px-3 py-2.5 text-sm text-slate-900 transition-colors focus:outline-none focus:ring-1",
          error ? "border-red-500 focus:ring-red-500" : "border-slate-300 hover:border-slate-400 focus:border-brand-600 focus:ring-brand-600"
        )}
        {...props}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const opt = typeof o === "string" ? { value: o, label: o } : o;
          return <option key={opt.value} value={opt.value}>{opt.label}</option>;
        })}
      </select>
      {error && <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
});

export default Select;
