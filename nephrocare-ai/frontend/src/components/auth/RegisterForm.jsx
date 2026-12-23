import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Stethoscope, User, UserPlus } from "lucide-react";
import * as authService from "../../services/authService";
import { getErrorMessage } from "../../services/api";
import useNotifications from "../../hooks/useNotifications";
import { BLOOD_GROUPS, GENDERS } from "../../utils/constants";
import { todayInput } from "../../utils/dateUtils";
import { validateRegister } from "../../utils/validators";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Select from "../ui/Select";
import ErrorMessage from "../common/ErrorMessage";

const INITIAL = {
  role: "patient", full_name: "", email: "", phone: "", password: "", confirm_password: "",
  date_of_birth: "", gender: "", blood_group: "",
  specialization: "Nephrology", qualifications: "", registration_number: "", experience_years: "", hospital_affiliation: "", city: "",
};

export default function RegisterForm() {
  const navigate = useNavigate();
  const { success } = useNotifications();
  const [values, setValues] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [done, setDone] = useState(null);
  const [loading, setLoading] = useState(false);

  const set = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
  const isDoctor = values.role === "doctor";

  const submit = async (e) => {
    e.preventDefault();
    setServerError(null);
    const errs = validateRegister(values);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = {
      role: values.role, full_name: values.full_name.trim(), email: values.email.trim(), password: values.password,
      phone: values.phone.trim() || null,
    };
    if (isDoctor) {
      Object.assign(payload, {
        specialization: values.specialization.trim(), qualifications: values.qualifications.trim(),
        registration_number: values.registration_number.trim(),
        experience_years: values.experience_years === "" ? 0 : Number(values.experience_years),
        hospital_affiliation: values.hospital_affiliation.trim() || null, city: values.city.trim() || null,
      });
    } else {
      Object.assign(payload, {
        date_of_birth: values.date_of_birth || null, gender: values.gender || null, blood_group: values.blood_group || null,
      });
    }
    setLoading(true);
    try {
      const res = await authService.register(payload);
      success(res.message);
      if (isDoctor) setDone(res.message);
      else navigate("/login", { replace: true, state: { email: values.email.trim(), message: res.message } });
    } catch (err) {
      setServerError(getErrorMessage(err, "Registration failed"));
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="space-y-4 text-center">
        <h1 className="text-2xl font-medium text-slate-900">Registration submitted</h1>
        <p className="text-sm text-slate-600">{done}</p>
        <Link to="/login"><Button variant="secondary">Back to login</Button></Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div>
        <h1 className="text-2xl font-medium text-slate-900">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500">Join NephroCare AI as a patient or a doctor.</p>
      </div>

      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Account type">
        {[{ v: "patient", label: "I'm a patient", icon: User }, { v: "doctor", label: "I'm a doctor", icon: Stethoscope }].map(({ v, label, icon: Icon }) => (
          <button
            key={v} type="button" role="radio" aria-checked={values.role === v}
            onClick={() => setValues((s) => ({ ...s, role: v }))}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition ${
              values.role === v ? "border-slate-900 bg-slate-100 text-slate-900" : "border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Icon size={16} aria-hidden /> {label}
          </button>
        ))}
      </div>

      <ErrorMessage message={serverError} />
      <Input label="Full name" name="full_name" autoComplete="name" value={values.full_name} onChange={set} error={errors.full_name} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Email" name="email" type="email" autoComplete="email" value={values.email} onChange={set} error={errors.email} required />
        <Input label="Phone" name="phone" type="tel" autoComplete="tel" value={values.phone} onChange={set} error={errors.phone} placeholder="+91 98765 43210" />
      </div>

      {isDoctor ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Specialization" name="specialization" value={values.specialization} onChange={set} error={errors.specialization} required />
            <Input label="Medical registration no." name="registration_number" value={values.registration_number} onChange={set} error={errors.registration_number} required hint="Verified by an administrator" />
          </div>
          <Input label="Qualifications" name="qualifications" value={values.qualifications} onChange={set} error={errors.qualifications} placeholder="MBBS, MD, DM (Nephrology)" required />
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Experience (years)" name="experience_years" type="number" min="0" max="70" value={values.experience_years} onChange={set} />
            <Input label="Hospital" name="hospital_affiliation" value={values.hospital_affiliation} onChange={set} />
            <Input label="City" name="city" value={values.city} onChange={set} />
          </div>
          <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
            Doctor accounts are reviewed by an administrator. You will be able to log in after your credentials are approved.
          </p>
        </>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Date of birth" name="date_of_birth" type="date" max={todayInput()} value={values.date_of_birth} onChange={set} error={errors.date_of_birth} />
          <Select label="Gender" name="gender" value={values.gender} onChange={set} options={GENDERS} placeholder="Select" />
          <Select label="Blood group" name="blood_group" value={values.blood_group} onChange={set} options={BLOOD_GROUPS} placeholder="Select" />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Password" name="password" type="password" autoComplete="new-password" value={values.password} onChange={set} error={errors.password} required hint="8+ characters, letters and numbers" />
        <Input label="Confirm password" name="confirm_password" type="password" autoComplete="new-password" value={values.confirm_password} onChange={set} error={errors.confirm_password} required />
      </div>
      <Button type="submit" loading={loading} icon={UserPlus} className="w-full">Create account</Button>
      <p className="text-center text-sm text-slate-500">
        Already registered? <Link to="/login" className="font-medium text-brand-600 hover:underline">Log in</Link>
      </p>
    </form>
  );
}
