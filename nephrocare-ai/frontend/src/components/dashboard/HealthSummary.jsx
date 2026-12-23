import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { METRICS } from "../../utils/constants";
import { formatDate } from "../../utils/formatters";
import Button from "../ui/Button";
import Card from "../ui/Card";
import HealthMetricCard from "../health/HealthMetricCard";
import Badge from "../ui/Badge";

export default function HealthSummary({ record }) {
  return (
    <Card
      title="Latest measurements"
      subtitle={record ? `Recorded ${formatDate(record.measured_at)}` : undefined}
      actions={<Link to="/patient/health-records/new"><Button size="sm" variant="secondary" icon={Plus}>Add record</Button></Link>}
    >
      {!record ? (
        <div className="py-8 text-center">
          <p className="text-sm text-slate-500">No measurements yet. Add a lab result and it will show up here with its typical range.</p>
        </div>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {record.ckd_stage && <Badge color="brand">eGFR category {record.ckd_stage}</Badge>}
            {record.egfr_calculated && <Badge>eGFR auto-calculated</Badge>}
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {record.systolic_bp && record.diastolic_bp && (
              <HealthMetricCard label="Blood pressure" value={`${record.systolic_bp}/${record.diastolic_bp}`} unit="mmHg"
                status={record.systolic_bp >= 140 || record.diastolic_bp >= 90 ? "high" : record.systolic_bp < 90 ? "low" : "normal"} />
            )}
            {METRICS.filter((m) => record[m.key] !== null && record[m.key] !== undefined).slice(0, 5).map((m) => (
              <HealthMetricCard key={m.key} metric={m} value={record[m.key]} />
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-500">Ranges are typical adult values and differ between labs. They are not a diagnosis</p>
        </>
      )}
    </Card>
  );
}
