import { useState } from "react";
import { KeyRound, Save } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import useAuth from "../../hooks/useAuth";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as patientService from "../../services/patientService";
import * as userService from "../../services/userService";
import { BLOOD_GROUPS, GENDERS } from "../../utils/constants";
import { todayInput } from "../../utils/dateUtils";
import { isPhone, passwordError } from "../../utils/validators";

function ProfileForm() {
  const { user, setUser } = useAuth();
  const { success, error } = useNotifications();
  const p = user.patient || {};
  const [v, setV] = useState({
    full_name: user.full_name, phone: user.phone || "", date_of_birth: p.date_of_birth || "", gender: p.gender || "",
    blood_group: p.blood_group || "", medical_history: p.medical_history || "",
    emergency_contact_name: p.emergency_contact_name || "", emergency_contact_phone: p.emergency_contact_phone || "",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (e) => setV({ ...v, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (v.full_name.trim().length < 2) errs.full_name = "Enter your name";
    if (!isPhone(v.phone)) errs.phone = "Enter a valid phone number";
    if (!isPhone(v.emergency_contact_phone)) errs.emergency_contact_phone = "Enter a valid phone number";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const updated = await patientService.updateProfile({
        full_name: v.full_name.trim(), phone: v.phone.trim() || null, date_of_birth: v.date_of_birth || null,
        gender: v.gender || null, blood_group: v.blood_group || null, medical_history: v.medical_history.trim() || null,
        emergency_contact_name: v.emergency_contact_name.trim() || null, emergency_contact_phone: v.emergency_contact_phone.trim() || null,
      });
      setUser(updated);
      success("Profile updated");
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title="Personal information" subtitle="Date of birth and sex are used to calculate eGFR (CKD-EPI 2021).">
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name" name="full_name" value={v.full_name} onChange={set} error={errors.full_name} required />
          <Input label="Email" value={user.email} disabled hint={user.email_verified ? "Verified" : "Not verified yet"} readOnly />
          <Input label="Phone" name="phone" type="tel" value={v.phone} onChange={set} error={errors.phone} />
          <Input label="Date of birth" name="date_of_birth" type="date" max={todayInput()} value={v.date_of_birth} onChange={set} />
          <Select label="Gender" name="gender" value={v.gender} onChange={set} options={GENDERS} placeholder="Select" />
          <Select label="Blood group" name="blood_group" value={v.blood_group} onChange={set} options={BLOOD_GROUPS} placeholder="Select" />
          <Input label="Emergency contact name" name="emergency_contact_name" value={v.emergency_contact_name} onChange={set} />
          <Input label="Emergency contact phone" name="emergency_contact_phone" type="tel" value={v.emergency_contact_phone} onChange={set} error={errors.emergency_contact_phone} />
        </div>
        <Input label="Relevant medical history" name="medical_history" as="textarea" rows={4} maxLength={4000} value={v.medical_history} onChange={set} placeholder="e.g. hypertension since 2018, type 2 diabetes" />
        <Button type="submit" icon={Save} loading={saving}>Save changes</Button>
      </form>
    </Card>
  );
}

export function PasswordForm() {
  const { success, error } = useNotifications();
  const [v, setV] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!v.current) errs.current = "Enter your current password";
    const pe = passwordError(v.next);
    if (pe) errs.next = pe;
    if (v.next !== v.confirm) errs.confirm = "Passwords do not match";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const res = await userService.changePassword(v.current, v.next);
      success(res.message);
      setV({ current: "", next: "", confirm: "" });
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title="Change password">
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-3">
        <Input label="Current password" type="password" autoComplete="current-password" value={v.current} onChange={(e) => setV({ ...v, current: e.target.value })} error={errors.current} />
        <Input label="New password" type="password" autoComplete="new-password" value={v.next} onChange={(e) => setV({ ...v, next: e.target.value })} error={errors.next} />
        <Input label="Confirm new password" type="password" autoComplete="new-password" value={v.confirm} onChange={(e) => setV({ ...v, confirm: e.target.value })} error={errors.confirm} />
        <div className="sm:col-span-3"><Button type="submit" icon={KeyRound} loading={saving}>Update password</Button></div>
      </form>
    </Card>
  );
}

export default function MyProfile() {
  return (
    <>
      <PageHeader title="My profile" subtitle="Manage your personal details and account security." />
      <div className="space-y-6">
        <ProfileForm />
        <PasswordForm />
      </div>
    </>
  );
}
