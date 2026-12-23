import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toSeries } from "../../utils/formatters";

export default function BloodPressureChart({ records, height = 260 }) {
  const data = toSeries(records, ["systolic_bp", "diastolic_bp"]);
  if (!data.length) return <p className="py-10 text-center text-sm text-slate-500">No blood pressure readings yet.</p>;
  return (
    <div role="img" aria-label="Blood pressure over time">
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} width={44} domain={[40, "auto"]} />
          <ReferenceLine y={130} stroke="rgb(var(--c-slate-400))" strokeDasharray="4 4" />
          <Tooltip />
          <Legend />
          <Line type="monotone" name="Systolic" dataKey="systolic_bp" stroke="var(--chart-1)" strokeWidth={2} dot={{ r: 3 }} connectNulls animationDuration={900} animationEasing="ease-out" />
          <Line type="monotone" name="Diastolic" dataKey="diastolic_bp" stroke="var(--chart-3)" strokeWidth={2} dot={{ r: 3 }} connectNulls animationDuration={900} animationEasing="ease-out" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
