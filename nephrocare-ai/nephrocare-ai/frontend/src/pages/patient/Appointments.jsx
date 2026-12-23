import { useState } from "react";
import { Link } from "react-router-dom";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import AppointmentCard from "../../components/doctors/AppointmentCard";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import useApi from "../../hooks/useApi";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as appointmentService from "../../services/appointmentService";
import { formatDate } from "../../utils/formatters";

const TABS = [["", "All"], ["pending", "Pending"], ["accepted", "Accepted"], ["completed", "Completed"], ["cancelled", "Cancelled"], ["rejected", "Rejected"]];

export default function Appointments() {
  const { success, error } = useNotifications();
  const [tab, setTab] = useState("");
  const { data, loading, error: loadError, execute } = useApi(appointmentService.listAppointments, { params: [tab] });
  const [busyId, setBusyId] = useState(null);
  const [toCancel, setToCancel] = useState(null);
  const [consult, setConsult] = useState({ open: false, loading: false, data: null });

  const run = async (id, fn, msg) => {
    setBusyId(id);
    try {
      await fn();
      success(msg);
      execute(tab);
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const onStatus = (a, status) => {
    if (status === "cancelled") return setToCancel(a);
    return run(a.id, () => appointmentService.updateStatus(a.id, status), "Appointment updated");
  };
  const onToggleShare = (a) =>
    run(a.id, () => appointmentService.updateSharing(a.id, !a.share_records), a.share_records ? "Sharing stopped" : "Records shared with the doctor");

  const viewConsultation = async (a) => {
    setConsult({ open: true, loading: true, data: null });
    try {
      setConsult({ open: true, loading: false, data: await appointmentService.getConsultation(a.id) });
    } catch (err) {
      setConsult({ open: false, loading: false, data: null });
      error(getErrorMessage(err));
    }
  };

  const confirmCancel = async () => {
    await run(toCancel.id, () => appointmentService.updateStatus(toCancel.id, "cancelled"), "Appointment cancelled");
    setToCancel(null);
  };

  return (
    <>
      <PageHeader title="Appointments" subtitle="Your consultation requests and history."
        actions={<Link to="/patient/find-doctors"><Button>Book a doctor</Button></Link>} />
      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter appointments">
        {TABS.map(([v, label]) => (
          <button key={label} role="tab" aria-selected={tab === v} onClick={() => setTab(v)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${tab === v ? "bg-primary text-primary-foreground" : "bg-surface text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}>
            {label}
          </button>
        ))}
      </div>
      {loading ? <LoadingSpinner /> : loadError ? <ErrorMessage message={loadError} onRetry={() => execute(tab)} /> : (data || []).length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">No appointments here yet.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((a) => <AppointmentCard key={a.id} appointment={a} viewer="patient" busy={busyId === a.id} onStatus={onStatus} onToggleShare={onToggleShare} onViewConsultation={viewConsultation} />)}
        </div>
      )}

      <Modal open={!!toCancel} onClose={() => setToCancel(null)} title="Cancel this appointment?" size="sm"
        footer={<><Button variant="secondary" onClick={() => setToCancel(null)}>Keep appointment</Button><Button variant="danger" loading={!!busyId} onClick={confirmCancel}>Cancel appointment</Button></>}>
        <p className="text-sm text-slate-600">Your appointment with <strong>{toCancel?.doctor_name}</strong> on {toCancel && formatDate(toCancel.scheduled_at)} will be cancelled.</p>
      </Modal>

      <Modal open={consult.open} onClose={() => setConsult({ open: false, loading: false, data: null })} title="Consultation notes">
        {consult.loading ? <LoadingSpinner /> : consult.data && (
          <dl className="space-y-3 text-sm">
            <div><dt className="font-medium text-slate-800">Notes</dt><dd className="whitespace-pre-wrap text-slate-600">{consult.data.notes}</dd></div>
            {consult.data.diagnosis_summary && <div><dt className="font-medium text-slate-800">Summary</dt><dd className="whitespace-pre-wrap text-slate-600">{consult.data.diagnosis_summary}</dd></div>}
            {consult.data.advice && <div><dt className="font-medium text-slate-800">Advice</dt><dd className="whitespace-pre-wrap text-slate-600">{consult.data.advice}</dd></div>}
            {consult.data.follow_up_date && <div><dt className="font-medium text-slate-800">Follow-up</dt><dd className="text-slate-600">{formatDate(consult.data.follow_up_date)}</dd></div>}
          </dl>
        )}
      </Modal>
    </>
  );
}
