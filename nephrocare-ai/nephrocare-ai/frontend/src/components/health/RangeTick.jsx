import { motion } from "framer-motion";

/**
 * Signature element: a thin track with the typical range shaded and a marker for the measured value.
 * It reads like the range column on a printed lab slip. Position is shown by the marker, not by colour alone.
 */
export default function RangeTick({ value, range, className = "" }) {
  if (value === null || value === undefined || !range) return null;
  const [lo, hi] = range;
  const span = hi - lo || 1;
  // visible window = typical range padded by 60% each side so out-of-range values stay on the track
  const min = lo - span * 0.6;
  const max = hi + span * 0.6;
  const clamp = (n) => Math.min(100, Math.max(0, n));
  const left = clamp(((lo - min) / (max - min)) * 100);
  const width = clamp(((hi - min) / (max - min)) * 100) - left;
  const pos = clamp(((value - min) / (max - min)) * 100);
  const state = value < lo ? "below" : value > hi ? "above" : "within";
  return (
    <div className={className} role="img" aria-label={`${state} the typical range ${lo} to ${hi}`}>
      <div className="relative h-1.5 rounded-full bg-slate-200">
        <span className="absolute inset-y-0 rounded-full bg-slate-400/60" style={{ left: `${left}%`, width: `${width}%` }} />
        <motion.span
          className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 rounded-full bg-brand-600"
          initial={{ left: `${left + width / 2}%`, opacity: 0 }}
          animate={{ left: `${pos}%`, opacity: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        />
      </div>
      <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
        <span>{lo}</span><span>{hi}</span>
      </div>
    </div>
  );
}
