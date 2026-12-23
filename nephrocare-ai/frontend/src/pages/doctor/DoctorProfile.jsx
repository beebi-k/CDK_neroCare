import { useState } from "react";
import { Save } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import DoctorProfileCard from "../../components/doctors/DoctorProfileCard";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import useAuth from "../../hooks/useAuth";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as doctorService from "../../services/doctorService";
import { isPhone } from "../../utils/validators";
import { PasswordForm } from "../patient/MyProfile";

export default function DoctorProfile() {
  const { user, setUser } = useAuth();
  const { success, error } = useNotifications();
  const d = user.doctor;
  const [v, setV] = useState({
    full_name: user.full_name, phone: user.phone || "", specialization: d.specialization, qualifications: d.qualifications,
    experience_years: d.experience_years, hospital_affiliation: d.hospital_affiliation || "", city: d.city || "", bio: d.bio || "",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (e) => setV({ ...v, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (v.full_name.trim().length < 2) errs.full_name = "Enter your name";
    if (!isPhone(v.phone)) errs.phone = "Enter a valid phone number";
    if (v.specialization.trim().length < 2) errs.specialization = "Required";
    if (v.qualifications.trim().length < 2) errs.qualifications = "Required";
    const exp = Number(v.experience_years);
    if (Number.isNaN(exp) || exp < 0 || exp > 70) errs.experience_years = "Enter 0–70";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const updated = await doctorService.updateMyProfile({
        full_name: v.full_name.trim(), phone: v.phone.trim() || null, specialization: v.specialization.trim(),
        qualifications: v.qualifications.trim(), experience_years: exp, hospital_affiliation: v.hospital_affiliation.trim() || null,
        city: v.city.trim() || null, bio: v.bio.trim() || null,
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
    <>
      <PageHeader title="My profile" subtitle="This information is shown to patients searching for doctors." />
      <div className="space-y-6">
        <DoctorProfileCard user={user} />
        <Card title="Professional details" subtitle="Your registration number can only be changed by contacting an administrator.">
          <form onSubmit={submit} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Full name" name="full_name" value={v.full_name} onChange={set} error={errors.full_name} required />
              <Input label="Phone" name="phone" type="tel" value={v.phone} onChange={set} error={errors.phone} />
              <Input label="Specialization" name="specialization" value={v.specialization} onChange={set} error={errors.specialization} required />
              <Input label="Experience (years)" name="experience_years" type="number" min="0" max="70" value={v.experience_years} onChange={set} error={errors.experience_years} />
              <Input label="Hospital / clinic" name="hospital_affiliation" value={v.hospital_affiliation} onChange={set} />
              <Input label="City" name="city" value={v.city} onChange={set} />
            </div>
            <Input label="Qualifications" name="qualifications" value={v.qualifications} onChange={set} error={errors.qualifications} required />
            <Input label="About you" name="bio" as="textarea" rows={4} maxLength={2000} value={v.bio} onChange={set} />
            <Button type="submit" icon={Save} loading={saving}>Save changes</Button>
          </form>
        </Card>
        <PasswordForm />
      </div>
    </>
  );
}
