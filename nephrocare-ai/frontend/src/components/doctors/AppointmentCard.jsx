import { Link } from "react-router-dom";
import { CalendarClock, FileText, Share2 } from "lucide-react";
import { APPOINTMENT_STATUS } from "../../utils/constants";
import { formatDateTime } from "../../utils/formatters";
import Badge from "../ui/Badge";
import Button from "../ui/Button";

/** viewer: 'patient' | 'doctor'. Actions are delegated to the parent page (which calls the services). */
export default function AppointmentCard({ appointment: a, viewer, busy, onStatus, onToggleShare, onViewConsultation }) {
  const st = APPOINTMENT_STATUS[a.status];
  const isDoctor = viewer === "doctor";
  const active = a.status === "pending" || a.status === "accepted";
  return (
    <article className="rounded-xl border border-slate-200 bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-medium text-slate-900">{isDoctor ? a.patient_name : a.doctor_name}</h3>
          <p className="text-sm text-slate-500">{isDoctor ? "Patient" : a.doctor_specialization}</p>
        </div>
        <Badge color={st.color}>{st.label}</Badge>
      </div>
      <p className="mt-3 flex items-center gap-2 text-sm text-slate-700"><CalendarClock size={16} className="text-slate-400" aria-hidden />{formatDateTime(a.scheduled_at)} · {a.duration_minutes} min</p>
      <p className="mt-2 text-sm text-slate-600"><span className="font-medium">Reason:</span> {a.reason}</p>
      {a.status_note && <p className="mt-1 text-sm text-slate-500"><span className="font-medium">Note:</span> {a.status_note}</p>}
      <p className="mt-2 flex items-center gap-2 text-xs text-slate-500"><Share2 size={14} aria-hidden />{a.share_records ? "Patient shared health records with the doctor" : "Health records not shared"}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {isDoctor && a.status === "pending" && (
          <>
            <Button size="sm" variant="success" loading={busy} onClick={() => onStatus(a, "accepted")}>Accept</Button>
            <Button size="sm" variant="danger" loading={busy} onClick={() => onStatus(a, "rejected")}>Reject</Button>
          </>
        )}
        {isDoctor && a.status === "accepted" && (
          <>
            <Link to={`/doctor/consultation/${a.id}`}><Button size="sm" icon={FileText}>Consultation notes</Button></Link>
            <Button size="sm" variant="secondary" loading={busy} onClick={() => onStatus(a, "completed")}>Mark completed</Button>
          </>
        )}
        {isDoctor && a.status === "completed" && (
          <Link to={`/doctor/consultation/${a.id}`}><Button size="sm" variant="secondary" icon={FileText}>{a.has_consultation ? "Edit notes" : "Add notes"}</Button></Link>
        )}
        {isDoctor && a.status === "accepted" && <Button size="sm" variant="ghost" loading={busy} onClick={() => onStatus(a, "cancelled")}>Cancel</Button>}
        {!isDoctor && active && (
          <>
            <Button size="sm" variant="secondary" loading={busy} onClick={() => onToggleShare(a)}>{a.share_records ? "Stop sharing records" : "Share my records"}</Button>
            <Button size="sm" variant="ghost" className="text-red-600" loading={busy} onClick={() => onStatus(a, "cancelled")}>Cancel appointment</Button>
          </>
        )}
        {!isDoctor && a.has_consultation && <Button size="sm" icon={FileText} onClick={() => onViewConsultation(a)}>View consultation notes</Button>}
      </div>
    </article>
  );
}
