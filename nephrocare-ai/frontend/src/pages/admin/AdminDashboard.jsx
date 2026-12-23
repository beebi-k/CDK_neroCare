import { BadgeCheck, Building2, CalendarCheck, HeartPulse, Activity, Users, UserCheck } from "lucide-react";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import QuickActions from "../../components/dashboard/QuickActions";
import StatCard from "../../components/dashboard/StatCard";
import Card from "../../components/ui/Card";
import useApi from "../../hooks/useApi";
import * as userService from "../../services/userService";

export default function AdminDashboard() {
  const { data: s, loading, error, execute } = useApi(userService.getAdminStats);
  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} onRetry={() => execute()} />;
  const bars = [["Patients", s.users.patient || 0], ["Doctors", s.users.doctor || 0], ["Admins", s.users.admin || 0]];
  const max = Math.max(...bars.map((b) => b[1]), 1);
  return (
    <>
      <PageHeader title="Administrator dashboard" subtitle="Platform overview." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total users" value={s.users.total} hint={`${s.active_users} active`} icon={Users} to="/admin/users" />
        <StatCard label="Pending doctors" value={s.pending_doctors} icon={BadgeCheck} tone="amber" to="/admin/doctors" hint={`${s.approved_doctors} approved`} />
        <StatCard label="Appointments" value={s.appointments.total} icon={CalendarCheck} tone="blue" to="/admin/activity" />
        <StatCard label="Hospitals" value={s.hospitals} icon={Building2} tone="green" to="/admin/hospitals" />
        <StatCard label="Health records" value={s.health_records} icon={HeartPulse} tone="slate" />
        <StatCard label="Screenings run" value={s.predictions} icon={Activity} tone="slate" />
        <StatCard label="Approved doctors" value={s.approved_doctors} icon={UserCheck} tone="green" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Users by role" className="lg:col-span-2">
          <ul className="space-y-3">
            {bars.map(([label, n]) => (
              <li key={label} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-3 text-sm">
                <span className="text-slate-600">{label}</span>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${(n / max) * 100}%` }} /></div>
                <span className="text-right font-medium">{n}</span>
              </li>
            ))}
          </ul>
        </Card>
        <QuickActions actions={[
          { to: "/admin/doctors", label: "Verify doctors", icon: BadgeCheck, description: `${s.pending_doctors} waiting` },
          { to: "/admin/users", label: "Manage users", icon: Users },
          { to: "/admin/hospitals", label: "Manage hospitals", icon: Building2 },
        ]} />
      </div>
    </>
  );
}
