import { BadgeCheck, Building2, History, LayoutDashboard, Users } from "lucide-react";
import { DashboardShell } from "../components/common/Sidebar";

const ITEMS = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/doctors", label: "Doctor Verification", icon: BadgeCheck },
  { to: "/admin/hospitals", label: "Hospitals", icon: Building2 },
  { to: "/admin/activity", label: "System Activity", icon: History },
];

export default function AdminLayout() {
  return <DashboardShell items={ITEMS} roleLabel="Administrator" />;
}
