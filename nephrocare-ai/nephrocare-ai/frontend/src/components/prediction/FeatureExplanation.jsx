import { formatNumber } from "../../utils/formatters";

const YES_NO = new Set(["hypertension", "diabetes_mellitus", "anemia", "pedal_edema", "poor_appetite"]);
const shown = (i) => (YES_NO.has(i.feature) ? (i.value ? "Yes" : "No") : formatNumber(i.value, 2));

/** SHAP-style contribution bars: red pushes the estimate up, green pushes it down. */
export default function FeatureExplanation({ items = [] }) {
  if (!items.length) return null;
  const max = Math.max(...items.map((i) => Math.abs(i.contribution)), 0.0001);
  return (
    <div>
      <h3 className="text-sm font-medium text-slate-800">What influenced this estimate</h3>
      <p className="mb-3 text-xs text-slate-500">Longer bars had a bigger effect on this particular estimate. This describes the model, not your cause of illness.</p>
      <ul className="space-y-2">
        {items.map((i) => {
          const up = i.contribution > 0;
          return (
            <li key={i.feature} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-center gap-3 text-sm">
              <div className="truncate">
                <span className="text-slate-700">{i.label}</span>
                {i.value !== null && i.value !== undefined && <span className="ml-1 text-xs text-slate-400">({shown(i)})</span>}
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${up ? "bg-red-400" : "bg-emerald-400"}`} style={{ width: `${Math.max(4, (Math.abs(i.contribution) / max) * 100)}%` }} />
                </div>
                <span className={`w-28 text-right text-xs ${up ? "text-red-600" : "text-emerald-600"}`}>{up ? "raises estimate" : "lowers estimate"}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
