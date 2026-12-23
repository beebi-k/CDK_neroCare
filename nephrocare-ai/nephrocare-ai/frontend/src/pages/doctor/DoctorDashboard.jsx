import { CalendarCheck, CheckCircle2, Clock, Users } from "lucide-react";
import { Link } from "react-router-dom";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import QuickActions from "../../components/dashboard/QuickActions";
import RecentActivity from "../../components/dashboard/RecentActivity";
import StatCard from "../../components/dashboard/StatCard";
import Badge from "../../components/ui/Badge";
import useApi from "../../hooks/useApi";
import useAuth from "../../hooks/useAuth";
import * as doctorService from "../../services/doctorService";
import { formatDateTime } from "../../utils/formatters";

export default function DoctorDashboard() {
  const { user } = useAuth();
  const { data, loading, error, execute } = useApi(doctorService.getMySummary);
  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} onRetry={() => execute()} />;
  return (
    <>
      <PageHeader title="Overview" subtitle={`${user.full_name} · your practice at a glance`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pending requests" value={data.pending_requests} icon={Clock} tone="amber" to="/doctor/appointments" />
        <StatCard label="Accepted" value={data.accepted} icon={CalendarCheck} tone="green" to="/doctor/appointments" />
        <StatCard label="Completed" value={data.completed} icon={CheckCircle2} tone="blue" />
        <StatCard label="Patients sharing records" value={data.authorized_patients} icon={Users} to="/doctor/patients" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentActivity title="Upcoming appointments" empty="No upcoming accepted appointments"
            items={data.upcoming_appointments.map((a) => ({
              id: a.id, title: a.patient_name, subtitle: a.reason,
              badge: <Link to={`/doctor/consultation/${a.id}`}><Badge color="brand">Open notes</Badge></Link>, time: formatDateTime(a.scheduled_at),
            }))} />
        </div>
        <QuickActions actions={[
          { to: "/doctor/appointments", label: "Manage appointments", icon: CalendarCheck },
          { to: "/doctor/patients", label: "View my patients", icon: Users },
        ]} />
      </div>
    </>
  );
}
