import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import CountUp from "../common/CountUp";

/** One figure, one label. No icon tile: the label already says what it is. */
export default function StatCard({ label, value, hint, to, index = 0 }) {
  const body = (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1], delay: Math.min(index, 5) * 0.05 }}
      className="h-full rounded-xl border border-slate-200 bg-surface p-4 transition-colors group-hover:border-slate-300"
    >
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 truncate font-figure text-2xl text-slate-900"><CountUp value={value} /></p>
      {hint && <p className="mt-1 truncate text-xs text-slate-500">{hint}</p>}
    </motion.div>
  );
  return to ? <Link to={to} className="group block h-full rounded-xl">{body}</Link> : <div className="group h-full">{body}</div>;
}
