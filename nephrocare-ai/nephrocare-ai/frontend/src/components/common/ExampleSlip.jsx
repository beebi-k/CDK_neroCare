import { motion } from "framer-motion";
import RangeTick from "../health/RangeTick";

// Invented sample values, shown only to illustrate the layout. Never real patient data.
const ROWS = [
  { label: "Serum creatinine", value: 1.1, unit: "mg/dL", range: [0.6, 1.3] },
  { label: "Potassium", value: 5.4, unit: "mmol/L", range: [3.5, 5.0] },
  { label: "Hemoglobin", value: 13.2, unit: "g/dL", range: [12, 17.5] },
];
const TREND = "M8 62 L58 56 L108 58 L158 46 L208 40 L258 33 L308 27";

export default function ExampleSlip({ className = "" }) {
  return (
    <figure className={className} aria-label="Example result with sample data">
      <div className="rounded-xl border border-slate-200 bg-surface">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <span className="eyebrow">EXAMPLE RESULT</span>
          <span className="eyebrow">sample data</span>
        </div>
        <ul className="divide-y divide-slate-200">
          {ROWS.map((r, i) => (
            <motion.li key={r.label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1], delay: 0.25 + i * 0.07 }}
              className="grid grid-cols-[1fr_auto] items-end gap-x-6 gap-y-2 px-5 py-4 sm:grid-cols-[1fr_9rem_5.5rem]">
              <span className="text-sm text-slate-700">{r.label}</span>
              <span className="text-right font-figure text-sm text-slate-900 sm:order-3">{r.value} <span className="text-xs text-slate-500">{r.unit}</span></span>
              <RangeTick className="col-span-2 sm:order-2 sm:col-span-1" value={r.value} range={r.range} />
            </motion.li>
          ))}
        </ul>
        <div className="border-t border-slate-200 px-5 py-4">
          <p className="eyebrow mb-2">CREATININE, LAST 6 DRAWS</p>
          <svg viewBox="0 0 316 70" className="w-full text-brand-600" fill="none" aria-hidden>
            <line x1="0" x2="316" y1="69" y2="69" stroke="currentColor" strokeOpacity="0.15" />
            <motion.path d={TREND} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.5 }} />
            <motion.circle cx="308" cy="27" r="3.5" fill="currentColor" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }} />
          </svg>
        </div>
      </div>
      <figcaption className="mt-3 text-xs text-slate-500">Layout preview. The values above are made up for illustration</figcaption>
    </figure>
  );
}
