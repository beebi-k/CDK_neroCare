import { useState } from "react";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";
import Select from "../../components/ui/Select";
import Table from "../../components/ui/Table";
import useApi from "../../hooks/useApi";
import * as userService from "../../services/userService";
import { APPOINTMENT_STATUS } from "../../utils/constants";
import { formatDateTime } from "../../utils/formatters";

const GROUPS = [["", "All activity"], ["auth", "Authentication"], ["doctor", "Doctor verification"], ["appointment", "Appointments"],
  ["health_record", "Health records"], ["prediction", "Predictions"], ["emergency", "Emergency"], ["hospital", "Hospitals"], ["user", "Account changes"]];

export default function SystemActivity() {
  const [action, setAction] = useState("");
  const logs = useApi(userService.listAuditLogs, { params: [{ limit: 100, ...(action && { action }) }] });
  const appts = useApi(userService.listAllAppointments);

  const logCols = [
    { key: "created_at", header: "Time", render: (l) => <span className="whitespace-nowrap">{formatDateTime(l.created_at)}</span> },
    { key: "action", header: "Action", render: (l) => <Badge color={l.action.includes("failed") || l.action.includes("reuse") ? "red" : "slate"}>{l.action}</Badge> },
    { key: "user_email", header: "User", render: (l) => l.user_email || "—" },
    { key: "entity_type", header: "Entity" },
    { key: "ip_address", header: "IP" },
  ];
  const apptCols = [
    { key: "scheduled_at", header: "When", render: (a) => formatDateTime(a.scheduled_at) },
    { key: "patient_name", header: "Patient" },
    { key: "doctor_name", header: "Doctor" },
    { key: "status", header: "Status", render: (a) => <Badge color={APPOINTMENT_STATUS[a.status].color}>{APPOINTMENT_STATUS[a.status].label}</Badge> },
    { key: "reason", header: "Reason", render: (a) => <span className="line-clamp-1 max-w-xs">{a.reason}</span> },
  ];

  return (
    <>
      <PageHeader title="System activity" subtitle="Audit log of important events and an overview of appointments." />
      <div className="space-y-6">
        <Card title="Audit log" subtitle="Most recent 100 events"
          actions={<Select aria-label="Filter activity" className="w-52" value={action} onChange={(e) => { setAction(e.target.value); logs.execute({ limit: 100, ...(e.target.value && { action: e.target.value }) }); }} options={GROUPS.map(([value, label]) => ({ value, label }))} />}>
          {logs.loading ? <LoadingSpinner /> : logs.error ? <ErrorMessage message={logs.error} onRetry={() => logs.execute({ limit: 100 })} /> : <Table columns={logCols} rows={logs.data || []} empty="No activity recorded" />}
        </Card>
        <Card title="Appointments overview" subtitle="Most recent 200">
          {appts.loading ? <LoadingSpinner /> : appts.error ? <ErrorMessage message={appts.error} onRetry={() => appts.execute()} /> : <Table columns={apptCols} rows={appts.data || []} empty="No appointments yet" />}
        </Card>
      </div>
    </>
  );
}
