import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Modal from "../../components/ui/Modal";
import Table from "../../components/ui/Table";
import useApi from "../../hooks/useApi";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as hospitalService from "../../services/hospitalService";
import { isPhone, validateNumberField } from "../../utils/validators";

const EMPTY = { name: "", address: "", city: "", state: "", phone: "", email: "", website: "", latitude: "", longitude: "",
  has_nephrology: false, has_dialysis: false, emergency_available: false, services_verified: false, is_active: true };

const Check = ({ label, checked, onChange, hint }) => (
  <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
    <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span>{label}{hint && <span className="block text-xs text-slate-400">{hint}</span>}</span>
  </label>
);

export default function HospitalManagement() {
  const { success, error } = useNotifications();
  const { data, loading, error: loadError, execute } = useApi(hospitalService.adminListHospitals);
  const [editing, setEditing] = useState(null); // null | {id?:string}
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const openNew = () => { setForm(EMPTY); setErrors({}); setEditing({}); };
  const openEdit = (h) => {
    setForm({ ...EMPTY, ...h, state: h.state || "", phone: h.phone || "", email: h.email || "", website: h.website || "",
      latitude: h.latitude ?? "", longitude: h.longitude ?? "" });
    setErrors({});
    setEditing({ id: h.id });
  };
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async () => {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = "Required";
    if (form.address.trim().length < 3) errs.address = "Required";
    if (form.city.trim().length < 2) errs.city = "Required";
    if (!isPhone(form.phone)) errs.phone = "Enter a valid phone number";
    const la = validateNumberField(form.latitude, { min: -90, max: 90, label: "Latitude" });
    const lo = validateNumberField(form.longitude, { min: -180, max: 180, label: "Longitude" });
    if (la) errs.latitude = la;
    if (lo) errs.longitude = lo;
    if (!!form.latitude !== !!form.longitude) errs.longitude = "Enter both latitude and longitude";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const payload = {
      name: form.name.trim(), address: form.address.trim(), city: form.city.trim(), state: form.state.trim() || null,
      phone: form.phone.trim() || null, email: form.email.trim() || null, website: form.website.trim() || null,
      latitude: form.latitude === "" ? null : Number(form.latitude), longitude: form.longitude === "" ? null : Number(form.longitude),
      has_nephrology: form.has_nephrology, has_dialysis: form.has_dialysis, emergency_available: form.emergency_available,
      services_verified: form.services_verified, is_active: form.is_active,
    };
    setSaving(true);
    try {
      if (editing.id) await hospitalService.adminUpdateHospital(editing.id, payload);
      else await hospitalService.adminCreateHospital(payload);
      success(editing.id ? "Hospital updated" : "Hospital added");
      setEditing(null);
      execute();
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      await hospitalService.adminDeleteHospital(toDelete.id);
      success("Hospital deleted");
      setToDelete(null);
      execute();
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: "name", header: "Hospital", render: (h) => <span className="font-medium">{h.name}</span> },
    { key: "city", header: "City" },
    { key: "phone", header: "Phone" },
    { key: "services", header: "Services", render: (h) => (
      <div className="flex flex-wrap gap-1">
        {h.has_nephrology && <Badge color="blue">Nephrology</Badge>}{h.has_dialysis && <Badge color="blue">Dialysis</Badge>}{h.emergency_available && <Badge color="red">Emergency</Badge>}
        {!h.has_nephrology && !h.has_dialysis && !h.emergency_available && "—"}
      </div>) },
    { key: "services_verified", header: "Verified", render: (h) => <Badge color={h.services_verified ? "green" : "amber"}>{h.services_verified ? "Verified" : "Unverified"}</Badge> },
    { key: "is_active", header: "Listed", render: (h) => (h.is_active ? "Yes" : "Hidden") },
    { key: "actions", header: "", render: (h) => (
      <div className="flex gap-1">
        <Button size="sm" variant="ghost" aria-label={`Edit ${h.name}`} onClick={() => openEdit(h)}><Pencil size={15} /></Button>
        <Button size="sm" variant="ghost" aria-label={`Delete ${h.name}`} className="text-red-600" onClick={() => setToDelete(h)}><Trash2 size={15} /></Button>
      </div>) },
  ];

  return (
    <>
      <PageHeader title="Hospital management" subtitle="Patients only see dialysis / nephrology / emergency services for hospitals marked as verified."
        actions={<Button icon={Plus} onClick={openNew}>Add hospital</Button>} />
      <Card padded={false}>
        <div className="p-4">
          {loading ? <LoadingSpinner /> : loadError ? <ErrorMessage message={loadError} onRetry={() => execute()} /> : <Table columns={columns} rows={data || []} empty="No hospitals added yet" />}
        </div>
      </Card>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Edit hospital" : "Add hospital"} size="lg"
        footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button loading={saving} onClick={save}>Save</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input className="sm:col-span-2" label="Name" name="name" value={form.name} onChange={set} error={errors.name} required />
          <Input className="sm:col-span-2" label="Address" name="address" value={form.address} onChange={set} error={errors.address} required />
          <Input label="City" name="city" value={form.city} onChange={set} error={errors.city} required />
          <Input label="State" name="state" value={form.state} onChange={set} />
          <Input label="Phone" name="phone" type="tel" value={form.phone} onChange={set} error={errors.phone} />
          <Input label="Email" name="email" type="email" value={form.email} onChange={set} />
          <Input className="sm:col-span-2" label="Website" name="website" value={form.website} onChange={set} />
          <Input label="Latitude" name="latitude" type="number" step="any" value={form.latitude} onChange={set} error={errors.latitude} />
          <Input label="Longitude" name="longitude" type="number" step="any" value={form.longitude} onChange={set} error={errors.longitude} />
          <div className="space-y-3 sm:col-span-2">
            <Check label="Has nephrology department" checked={form.has_nephrology} onChange={(v) => setForm({ ...form, has_nephrology: v })} />
            <Check label="Provides dialysis" checked={form.has_dialysis} onChange={(v) => setForm({ ...form, has_dialysis: v })} />
            <Check label="24x7 emergency available" checked={form.emergency_available} onChange={(v) => setForm({ ...form, emergency_available: v })} />
            <Check label="Services verified" hint="Tick only after confirming these services with the hospital. Unverified services are never shown to patients." checked={form.services_verified} onChange={(v) => setForm({ ...form, services_verified: v })} />
            <Check label="Listed (visible to patients)" checked={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} />
          </div>
        </div>
      </Modal>
      <Modal open={!!toDelete} onClose={() => setToDelete(null)} title="Delete hospital?" size="sm"
        footer={<><Button variant="secondary" onClick={() => setToDelete(null)}>Cancel</Button><Button variant="danger" loading={saving} onClick={remove}>Delete</Button></>}>
        <p className="text-sm text-slate-600">“{toDelete?.name}” will be removed from the directory.</p>
      </Modal>
    </>
  );
}
