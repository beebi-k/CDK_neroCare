import { useState } from "react";
import { Save } from "lucide-react";
import { METRICS } from "../../utils/constants";
import { toISO, toLocalInput } from "../../utils/dateUtils";
import { validateNumberField } from "../../utils/validators";
import Button from "../ui/Button";
import Input from "../ui/Input";

const emptyValues = () => ({
  measured_at: toLocalInput(), systolic_bp: "", diastolic_bp: "", notes: "",
  ...Object.fromEntries(METRICS.map((m) => [m.key, ""])),
});

function fromRecord(rec) {
  const v = emptyValues();
  v.measured_at = toLocalInput(rec.measured_at);
  v.notes = rec.notes || "";
  ["systolic_bp", "diastolic_bp", ...METRICS.map((m) => m.key)].forEach((k) => {
    // an auto-calculated eGFR is left blank so it is recalculated if creatinine changes
    if (k === "egfr" && rec.egfr_calculated) return;
    v[k] = rec[k] ?? "";
  });
  return v;
}

export default function HealthRecordForm({ initial, onSubmit, submitting, submitLabel = "Save record" }) {
  const [values, setValues] = useState(() => (initial ? fromRecord(initial) : emptyValues()));
  const [errors, setErrors] = useState({});
  const set = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    const bp = { min: 50, max: 300 };
    const e1 = validateNumberField(values.systolic_bp, { ...bp, label: "Systolic" });
    const e2 = validateNumberField(values.diastolic_bp, { min: 30, max: 200, label: "Diastolic" });
    if (e1) errs.systolic_bp = e1;
    if (e2) errs.diastolic_bp = e2;
    if (!!values.systolic_bp !== !!values.diastolic_bp) errs.diastolic_bp = "Enter both systolic and diastolic values";
    if (values.systolic_bp && values.diastolic_bp && Number(values.systolic_bp) <= Number(values.diastolic_bp)) {
      errs.systolic_bp = "Systolic must be higher than diastolic";
    }
    METRICS.forEach((m) => {
      const err = validateNumberField(values[m.key], m);
      if (err) errs[m.key] = err;
    });
    if (new Date(values.measured_at) > new Date(Date.now() + 86400000)) errs.measured_at = "Date cannot be in the future";
    const anyValue = ["systolic_bp", ...METRICS.map((m) => m.key)].some((k) => values[k] !== "");
    if (!anyValue) errs.form = "Enter at least one measurement";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = { measured_at: toISO(values.measured_at), notes: values.notes.trim() || null };
    ["systolic_bp", "diastolic_bp"].forEach((k) => { payload[k] = values[k] === "" ? null : Math.round(Number(values[k])); });
    METRICS.forEach((m) => { payload[m.key] = values[m.key] === "" ? null : Number(values[m.key]); });
    onSubmit(payload);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      {errors.form && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{errors.form}</p>}
      <Input label="Measurement date & time" name="measured_at" type="datetime-local" max={toLocalInput()} value={values.measured_at} onChange={set} error={errors.measured_at} required />

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-800">Blood pressure</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Systolic" name="systolic_bp" type="number" inputMode="numeric" unit="mmHg" value={values.systolic_bp} onChange={set} error={errors.systolic_bp} />
          <Input label="Diastolic" name="diastolic_bp" type="number" inputMode="numeric" unit="mmHg" value={values.diastolic_bp} onChange={set} error={errors.diastolic_bp} />
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-800">Laboratory & body measurements</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {METRICS.map((m) => (
            <Input key={m.key} label={m.label} name={m.key} type="number" step={m.step} inputMode="decimal" unit={m.unit}
              value={values[m.key]} onChange={set} error={errors[m.key]} hint={m.hint} />
          ))}
        </div>
      </fieldset>

      <Input label="Notes (optional)" name="notes" as="textarea" rows={3} maxLength={2000} value={values.notes} onChange={set} />
      <Button type="submit" loading={submitting} icon={Save}>{submitLabel}</Button>
    </form>
  );
}
