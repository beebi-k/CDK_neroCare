import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { RISK_LEVELS } from "../../utils/constants";
import { formatDateTime, formatPercent } from "../../utils/formatters";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Card from "../ui/Card";
import FeatureExplanation from "./FeatureExplanation";

const BAR = { low: "bg-emerald-500", moderate: "bg-amber-500", high: "bg-red-500" };

export default function PredictionResult({ result }) {
  if (!result) return null;
  const risk = RISK_LEVELS[result.risk_level];
  return (
    <Card title="Your screening estimate" subtitle={`${result.model_name} · ${result.model_version} · ${formatDateTime(result.created_at)}`}
      actions={<Badge color={risk.color}>{risk.label}</Badge>}>
      <div className="space-y-6">
        <div>
          <div className="mb-1 flex items-end justify-between">
            <span className="text-sm text-slate-500">Model-estimated probability of CKD pattern</span>
            <span className="text-3xl font-medium text-slate-900">{formatPercent(result.probability)}</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-slate-100" role="meter" aria-valuenow={Math.round(result.probability * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Estimated probability">
            <div className={`h-full ${BAR[result.risk_level]}`} style={{ width: `${Math.max(2, result.probability * 100)}%` }} />
          </div>
        </div>

        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <ShieldAlert className="mt-0.5 shrink-0" size={18} aria-hidden />
          <p>{result.disclaimer} Only a doctor can diagnose kidney disease, usually with repeated blood and urine tests.</p>
        </div>

        {result.missing_features?.length > 0 && (
          <p className="text-xs text-slate-500">Not provided (filled in automatically by the model): {result.missing_features.join(", ").replaceAll("_", " ")}.</p>
        )}
        <FeatureExplanation items={result.explanation} />
        <div className="flex flex-wrap gap-2">
          <Link to="/patient/find-doctors"><Button>Consult a nephrologist</Button></Link>
          <Link to="/patient/health-records/new"><Button variant="secondary">Record my measurements</Button></Link>
        </div>
      </div>
    </Card>
  );
}
