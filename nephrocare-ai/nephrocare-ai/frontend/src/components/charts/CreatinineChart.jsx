import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toSeries } from "../../utils/formatters";

export default function CreatinineChart({ records, height = 260 }) {
  const data = toSeries(records, ["serum_creatinine"]);
  if (!data.length) return <p className="py-10 text-center text-sm text-slate-500">No creatinine values recorded yet.</p>;
  return (
    <div role="img" aria-label="Serum creatinine over time">
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} width={44} domain={[0, "auto"]} />
          <ReferenceArea y1={0.6} y2={1.3} fill="rgb(var(--c-slate-400))" fillOpacity={0.14} label={{ value: "typical", fontSize: 10, fill: "rgb(var(--c-slate-500))", position: "insideTopLeft" }} />
          <Tooltip formatter={(v) => [`${v} mg/dL`, "Creatinine"]} />
          <Line type="monotone" dataKey="serum_creatinine" stroke="var(--chart-1)" strokeWidth={2} dot={{ r: 3 }} connectNulls animationDuration={900} animationEasing="ease-out" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
