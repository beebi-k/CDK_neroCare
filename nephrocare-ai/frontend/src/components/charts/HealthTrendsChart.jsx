import { useState } from "react";
import { CartesianGrid, Line, ReferenceArea, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { METRICS } from "../../utils/constants";
import { toSeries } from "../../utils/formatters";
import Select from "../ui/Select";

export default function HealthTrendsChart({ records, height = 260, defaultMetric = "hemoglobin" }) {
  const [metricKey, setMetricKey] = useState(defaultMetric);
  const metric = METRICS.find((m) => m.key === metricKey);
  const data = toSeries(records, [metricKey]);
  return (
    <div>
      <Select className="mb-3 max-w-xs" aria-label="Choose measurement" value={metricKey} onChange={(e) => setMetricKey(e.target.value)}
        options={METRICS.map((m) => ({ value: m.key, label: `${m.label} (${m.unit})` }))} />
      {!data.length ? (
        <p className="py-10 text-center text-sm text-slate-500">No {metric.label.toLowerCase()} values recorded yet.</p>
      ) : (
        <div role="img" aria-label={`${metric.label} over time`}>
          <ResponsiveContainer width="100%" height={height}>
            <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} width={52} domain={[(min) => Math.max(0, Math.floor(min * 0.9 * 10) / 10), (max) => Math.ceil(max * 1.1 * 10) / 10]} />
              <Tooltip formatter={(v) => [`${v} ${metric.unit}`, metric.label]} />
              {metric.ref && <ReferenceArea y1={metric.ref[0]} y2={metric.ref[1]} fill="rgb(var(--c-slate-400))" fillOpacity={0.14} ifOverflow="hidden" />}
              <Line type="monotone" dataKey={metricKey} stroke="var(--chart-1)" strokeWidth={2} dot={{ r: 3 }} connectNulls isAnimationActive animationDuration={900} animationEasing="ease-out" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
