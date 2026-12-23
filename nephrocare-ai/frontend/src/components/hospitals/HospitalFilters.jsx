import { LocateFixed, Search } from "lucide-react";
import Button from "../ui/Button";
import Input from "../ui/Input";

const Check = ({ label, checked, onChange }) => (
  <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
    <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    {label}
  </label>
);

export default function HospitalFilters({ values, onChange, onSearch, onUseLocation, locating, locationMessage }) {
  const set = (k) => (v) => onChange({ ...values, [k]: v });
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSearch(); }} className="space-y-4 rounded-xl border border-slate-200 bg-surface p-4 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Hospital name" value={values.q} onChange={(e) => set("q")(e.target.value)} placeholder="e.g. Kidney Centre" />
        <Input label="City" value={values.city} onChange={(e) => set("city")(e.target.value)} placeholder="e.g. Hyderabad" />
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <Check label="Dialysis (verified)" checked={values.dialysis} onChange={set("dialysis")} />
        <Check label="Nephrology (verified)" checked={values.nephrology} onChange={set("nephrology")} />
        <Check label="Emergency (verified)" checked={values.emergency} onChange={set("emergency")} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" icon={Search}>Search</Button>
        <Button type="button" variant="secondary" icon={LocateFixed} loading={locating} onClick={onUseLocation}>Use my location</Button>
        {locationMessage && <span className="text-xs text-slate-500">{locationMessage}</span>}
      </div>
    </form>
  );
}
