import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import DoctorCard from "../../components/doctors/DoctorCard";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Modal from "../../components/ui/Modal";
import useApi from "../../hooks/useApi";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as appointmentService from "../../services/appointmentService";
import * as doctorService from "../../services/doctorService";
import { minAppointmentInput, toISO } from "../../utils/dateUtils";

export default function FindDoctors() {
  const navigate = useNavigate();
  const { success, error } = useNotifications();
  const [filters, setFilters] = useState({ q: "", city: "" });
  const [applied, setApplied] = useState({});
  const { data, loading, error: loadError, execute } = useApi(doctorService.searchDoctors, { params: [applied] });
  const [doctor, setDoctor] = useState(null);
  const [form, setForm] = useState({ scheduled_at: "", reason: "", share_records: false });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const search = (e) => {
    e.preventDefault();
    const params = { ...(filters.q.trim() && { q: filters.q.trim() }), ...(filters.city.trim() && { city: filters.city.trim() }) };
    setApplied(params);
    execute(params);
  };

  const openBooking = (d) => {
    setDoctor(d);
    setForm({ scheduled_at: "", reason: "", share_records: false });
    setErrors({});
  };

  const book = async () => {
    const errs = {};
    if (!form.scheduled_at) errs.scheduled_at = "Choose a date and time";
    else if (new Date(form.scheduled_at) < new Date(Date.now() + 5 * 60000)) errs.scheduled_at = "Choose a time in the future";
    if (form.reason.trim().length < 3) errs.reason = "Briefly describe the reason for your visit";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await appointmentService.requestAppointment({
        doctor_id: doctor.id, scheduled_at: toISO(form.scheduled_at), reason: form.reason.trim(), share_records: form.share_records,
      });
      success("Appointment requested. The doctor will confirm shortly.");
      setDoctor(null);
      navigate("/patient/appointments");
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Find a nephrologist" subtitle="Doctors listed here have been verified by an administrator." />
      <form onSubmit={search} className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-surface p-4 shadow-sm">
        <Input className="min-w-[14rem] flex-1" label="Name, specialization or hospital" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
        <Input className="min-w-[10rem]" label="City" value={filters.city} onChange={(e) => setFilters({ ...filters, city: e.target.value })} />
        <Button type="submit" icon={Search}>Search</Button>
      </form>

      {loading ? <LoadingSpinner /> : loadError ? <ErrorMessage message={loadError} onRetry={() => execute(applied)} /> : (data || []).length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">No verified doctors found. Try a different search.</div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.map((d) => <DoctorCard key={d.id} doctor={d} onBook={openBooking} />)}</div>
      )}

      <Modal open={!!doctor} onClose={() => setDoctor(null)} title={`Request appointment${doctor ? ` with ${doctor.full_name}` : ""}`}
        footer={<><Button variant="secondary" onClick={() => setDoctor(null)}>Cancel</Button><Button loading={saving} onClick={book}>Send request</Button></>}>
        <div className="space-y-4">
          <Input label="Preferred date & time" type="datetime-local" min={minAppointmentInput()} value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} error={errors.scheduled_at} required />
          <Input label="Reason for visit" as="textarea" rows={3} maxLength={1000} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} error={errors.reason} required />
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600" checked={form.share_records} onChange={(e) => setForm({ ...form, share_records: e.target.checked })} />
            <span><strong>Share my health records and screening history with this doctor</strong><br /><span className="text-slate-500">Access starts only if the doctor accepts, and you can stop sharing at any time.</span></span>
          </label>
        </div>
      </Modal>
    </>
  );
}
