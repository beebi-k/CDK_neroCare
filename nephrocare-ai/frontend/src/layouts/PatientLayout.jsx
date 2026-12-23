import { Activity, Bot, CalendarCheck, FileText, HeartPulse, Hospital, LayoutDashboard, Siren, Stethoscope, User } from "lucide-react";
import { DashboardShell } from "../components/common/Sidebar";

const ITEMS = [
  { to: "/patient/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/patient/ckd-prediction", label: "CKD Screening", icon: Activity },
  { to: "/patient/health-records", label: "Health Records", icon: HeartPulse },
  { to: "/patient/reports", label: "Medical Reports", icon: FileText },
  { to: "/patient/find-doctors", label: "Find Doctors", icon: Stethoscope },
  { to: "/patient/appointments", label: "Appointments", icon: CalendarCheck },
  { to: "/patient/find-hospitals", label: "Find Hospitals", icon: Hospital },
  { to: "/patient/emergency", label: "Emergency", icon: Siren },
  { to: "/patient/ai-assistant", label: "AI Assistant", icon: Bot },
  { to: "/patient/profile", label: "My Profile", icon: User },
];

export default function PatientLayout() {
  return <DashboardShell items={ITEMS} roleLabel="Patient" />;
}
