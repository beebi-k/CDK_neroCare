import { useState } from "react";
import { Check, X } from "lucide-react";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Modal from "../../components/ui/Modal";
import useApi from "../../hooks/useApi";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as doctorService from "../../services/doctorService";
import { formatDate } from "../../utils/formatters";

const TABS = [["pending", "Pending"], ["approved", "Approved"], ["rejected", "Rejected"], ["", "All"]];
const COLOR = { pending: "amber", approved: "green", rejected: "red" };

export default function DoctorVerification() {
  const { success, error } = useNotifications();
  const [tab, setTab] = useState("pending");
  const { data, loading, error: loadError, execute } = useApi(doctorService.listDoctorsAdmin, { params: [tab] });
  const [action, setAction] = useState(null); // {doctor, status}
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const open = (doctor, status) => { setNote(""); setAction({ doctor, status }); };
  const confirm = async () => {
    setBusy(true);
    try {
      await doctorService.verifyDoctor(action.doctor.id, action.status, note.trim() || undefined);
      success(`Doctor ${action.status}`);
      setAction(null);
      execute(tab);
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Doctor verification" subtitle="Check each doctor's qualifications and medical registration number against the official medical council register before approving." />
      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
        {TABS.map(([v, label]) => (
          <button key={label} role="tab" aria-selected={tab === v} onClick={() => setTab(v)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === v ? "bg-primary text-primary-foreground" : "bg-surface text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}>{label}</button>
        ))}
      </div>
      {loading ? <LoadingSpinner /> : loadError ? <ErrorMessage message={loadError} onRetry={() => execute(tab)} /> : (data || []).length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">No doctors in this view.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((d) => (
            <article key={d.id} className="rounded-xl border border-slate-200 bg-surface p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div><h3 className="font-medium text-slate-900">{d.full_name}</h3><p className="text-sm text-slate-500">{d.email}{d.phone ? ` · ${d.phone}` : ""}</p></div>
                <Badge color={COLOR[d.verification_status]}>{d.verification_status}</Badge>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div><dt className="text-slate-500">Specialization</dt><dd className="font-medium">{d.specialization}</dd></div>
                <div><dt className="text-slate-500">Registration no.</dt><dd className="font-mono font-medium">{d.registration_number}</dd></div>
                <div className="col-span-2"><dt className="text-slate-500">Qualifications</dt><dd>{d.qualifications}</dd></div>
                <div><dt className="text-slate-500">Experience</dt><dd>{d.experience_years} years</dd></div>
                <div><dt className="text-slate-500">Applied</dt><dd>{formatDate(d.created_at)}</dd></div>
                {d.hospital_affiliation && <div className="col-span-2"><dt className="text-slate-500">Hospital</dt><dd>{d.hospital_affiliation}{d.city ? `, ${d.city}` : ""}</dd></div>}
                {d.verification_note && <div className="col-span-2"><dt className="text-slate-500">Note</dt><dd>{d.verification_note}</dd></div>}
              </dl>
              <div className="mt-4 flex gap-2">
                {d.verification_status !== "approved" && <Button size="sm" variant="success" icon={Check} onClick={() => open(d, "approved")}>Approve</Button>}
                {d.verification_status !== "rejected" && <Button size="sm" variant="danger" icon={X} onClick={() => open(d, "rejected")}>Reject</Button>}
              </div>
            </article>
          ))}
        </div>
      )}
      <Modal open={!!action} onClose={() => setAction(null)} title={`${action?.status === "approved" ? "Approve" : "Reject"} ${action?.doctor.full_name}?`} size="sm"
        footer={<><Button variant="secondary" onClick={() => setAction(null)}>Cancel</Button><Button variant={action?.status === "approved" ? "success" : "danger"} loading={busy} onClick={confirm}>Confirm</Button></>}>
        <Input label="Note (optional, visible to the doctor)" as="textarea" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
      </Modal>
    </>
  );
}
