import { Activity, Bot, CalendarCheck, FileText, HeartPulse, Hospital, Siren, Stethoscope } from "lucide-react";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import HealthSummary from "../../components/dashboard/HealthSummary";
import QuickActions from "../../components/dashboard/QuickActions";
import RecentActivity from "../../components/dashboard/RecentActivity";
import StatCard from "../../components/dashboard/StatCard";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";
import HealthTrendsChart from "../../components/charts/HealthTrendsChart";
import useApi from "../../hooks/useApi";
import useAuth from "../../hooks/useAuth";
import * as healthService from "../../services/healthService";
import * as patientService from "../../services/patientService";
import { RISK_LEVELS } from "../../utils/constants";
import { formatDateTime, formatPercent } from "../../utils/formatters";

export default function PatientDashboard() {
  const { user } = useAuth();
  const summary = useApi(patientService.getSummary);
  const records = useApi(healthService.listRecords, { params: [{ limit: 60 }] });

  if (summary.loading) return <LoadingSpinner />;
  if (summary.error) return <ErrorMessage message={summary.error} onRetry={() => summary.execute()} />;
  const s = summary.data;
  const lp = s.last_prediction;

  return (
    <>
      <PageHeader title="Overview" subtitle={`${user.full_name.split(" ")[0]}, here is your kidney-health data`} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard index={0} label="Health records" value={s.record_count} to="/patient/health-records" />
        <StatCard index={1} label="Screenings run" value={s.prediction_count} to="/patient/ckd-prediction"
          hint={lp ? `Last: ${RISK_LEVELS[lp.risk_level].label}` : "None yet"} />
        <StatCard index={2} label="Reports" value={s.report_count} to="/patient/reports" />
        <StatCard index={3} label="Upcoming appointments" value={s.upcoming_appointments.length} to="/patient/appointments" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Card title="Trend" subtitle="Shaded band is the typical adult range">
            <HealthTrendsChart records={records.data || []} defaultMetric="serum_creatinine" height={320} />
          </Card>
          <HealthSummary record={s.latest_record} />
          <RecentActivity title="Recent screenings" empty="No screenings yet. Your first estimate takes about a minute"
            items={s.recent_predictions.map((p) => ({
              id: p.id, title: `Estimate ${formatPercent(p.probability)}`, subtitle: "CKD screening",
              badge: <Badge color={RISK_LEVELS[p.risk_level].color}>{RISK_LEVELS[p.risk_level].label}</Badge>, time: formatDateTime(p.created_at),
            }))} />
        </div>
        <div className="space-y-6">
          <RecentActivity title="Upcoming appointments" empty="Nothing booked"
            items={s.upcoming_appointments.map((a) => ({
              id: a.id, title: a.doctor_name, subtitle: a.reason, badge: <Badge color={a.status === "accepted" ? "green" : "amber"}>{a.status}</Badge>, time: formatDateTime(a.scheduled_at),
            }))} />
          <QuickActions actions={[
            { to: "/patient/ckd-prediction", label: "Run CKD screening", icon: Activity, description: "ML estimate with explanation" },
            { to: "/patient/health-records/new", label: "Add measurements", icon: HeartPulse },
            { to: "/patient/find-doctors", label: "Find a nephrologist", icon: Stethoscope },
            { to: "/patient/find-hospitals", label: "Find hospitals", icon: Hospital },
            { to: "/patient/ai-assistant", label: "Ask the AI assistant", icon: Bot },
            { to: "/patient/emergency", label: "Emergency help", icon: Siren, description: "Red-flag symptoms and 112" },
          ]} />
        </div>
      </div>
    </>
  );
}
