import { useState } from "react";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import AppointmentCard from "../../components/doctors/AppointmentCard";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Modal from "../../components/ui/Modal";
import useApi from "../../hooks/useApi";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as appointmentService from "../../services/appointmentService";

const TABS = [["pending", "Requests"], ["accepted", "Accepted"], ["completed", "Completed"], ["", "All"], ["rejected", "Rejected"], ["cancelled", "Cancelled"]];
const LABELS = { accepted: "Accept", rejected: "Reject", cancelled: "Cancel", completed: "Complete" };

export default function AppointmentManagement() {
  const { success, error } = useNotifications();
  const [tab, setTab] = useState("pending");
  const { data, loading, error: loadError, execute } = useApi(appointmentService.listAppointments, { params: [tab] });
  const [busyId, setBusyId] = useState(null);
  const [pending, setPending] = useState(null); // {appointment, status}
  const [note, setNote] = useState("");

  const apply = async (a, status, noteText) => {
    setBusyId(a.id);
    try {
      await appointmentService.updateStatus(a.id, status, noteText || undefined);
      success(`Appointment ${status}`);
      execute(tab);
      return true;
    } catch (err) {
      error(getErrorMessage(err));
      return false;
    } finally {
      setBusyId(null);
    }
  };

  // reject / cancel ask for an optional note first; accept / complete go straight through
  const onStatus = (a, status) => {
    if (status === "rejected" || status === "cancelled") { setNote(""); setPending({ a, status }); return undefined; }
    return apply(a, status);
  };
  const confirm = async () => {
    if (await apply(pending.a, pending.status, note.trim())) setPending(null);
  };

  return (
    <>
      <PageHeader title="Appointments" subtitle="Accept or reject requests and record consultations." />
      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter appointments">
        {TABS.map(([v, label]) => (
          <button key={label} role="tab" aria-selected={tab === v} onClick={() => setTab(v)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === v ? "bg-primary text-primary-foreground" : "bg-surface text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}>{label}</button>
        ))}
      </div>
      {loading ? <LoadingSpinner /> : loadError ? <ErrorMessage message={loadError} onRetry={() => execute(tab)} /> : (data || []).length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">No appointments in this view.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((a) => <AppointmentCard key={a.id} appointment={a} viewer="doctor" busy={busyId === a.id} onStatus={onStatus} />)}
        </div>
      )}
      <Modal open={!!pending} onClose={() => setPending(null)} title={`${pending ? LABELS[pending.status] : ""} appointment`} size="sm"
        footer={<><Button variant="secondary" onClick={() => setPending(null)}>Back</Button><Button variant="danger" loading={!!busyId} onClick={confirm}>Confirm</Button></>}>
        <p className="mb-3 text-sm text-slate-600">The patient will see this status{pending?.a ? ` for ${pending.a.patient_name}` : ""}. You can add a short note.</p>
        <Input label="Note to patient (optional)" as="textarea" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
      </Modal>
    </>
  );
}
