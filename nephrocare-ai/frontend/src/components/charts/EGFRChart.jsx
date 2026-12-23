import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toSeries } from "../../utils/formatters";

export default function EGFRChart({ records, height = 260 }) {
  const data = toSeries(records, ["egfr"]);
  if (!data.length) return <p className="py-10 text-center text-sm text-slate-500">No eGFR values yet. Add creatinine and your profile's date of birth and sex to calculate it.</p>;
  return (
    <div role="img" aria-label="eGFR over time">
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 8, right: 30, bottom: 0, left: -8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} width={44} domain={[0, (max) => Math.max(100, Math.ceil(max / 10) * 10)]} />
          <ReferenceLine y={60} stroke="rgb(var(--c-slate-400))" strokeDasharray="4 4" label={{ value: "60", fontSize: 10, fill: "rgb(var(--c-slate-500))", position: "right" }} />
          <ReferenceLine y={30} stroke="rgb(var(--c-slate-400))" strokeDasharray="4 4" label={{ value: "30", fontSize: 10, fill: "rgb(var(--c-slate-500))", position: "right" }} />
          <ReferenceLine y={15} stroke="rgb(var(--c-slate-400))" strokeDasharray="4 4" label={{ value: "15", fontSize: 10, fill: "rgb(var(--c-slate-500))", position: "right" }} />
          <Tooltip formatter={(v) => [`${v} mL/min/1.73m²`, "eGFR"]} />
          <Line type="monotone" dataKey="egfr" stroke="var(--chart-1)" strokeWidth={2} dot={{ r: 3 }} connectNulls animationDuration={900} animationEasing="ease-out" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
