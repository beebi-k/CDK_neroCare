import { CalendarCheck, LayoutDashboard, UserCog, Users } from "lucide-react";
import { DashboardShell } from "../components/common/Sidebar";

const ITEMS = [
  { to: "/doctor/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/doctor/patients", label: "My Patients", icon: Users },
  { to: "/doctor/appointments", label: "Appointments", icon: CalendarCheck },
  { to: "/doctor/profile", label: "My Profile", icon: UserCog },
];

export default function DoctorLayout() {
  return <DashboardShell items={ITEMS} roleLabel="Doctor" />;
}
