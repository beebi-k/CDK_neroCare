import { rangeStatus } from "../../utils/formatters";
import HealthStatusBadge from "./HealthStatusBadge";
import RangeTick from "./RangeTick";

export default function HealthMetricCard({ metric, label, value, unit, status }) {
  const title = metric?.label ?? label;
  const u = metric?.unit ?? unit;
  const st = status ?? (metric ? rangeStatus(Number(value), metric.ref) : null);
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs text-slate-500">{title}</p>
        {st && <HealthStatusBadge status={st} />}
      </div>
      <p className="mt-1.5 font-figure text-xl text-slate-900">
        {value} <span className="text-xs text-slate-500">{u}</span>
      </p>
      {metric?.ref && <RangeTick className="mt-3" value={Number(value)} range={metric.ref} />}
    </div>
  );
}
