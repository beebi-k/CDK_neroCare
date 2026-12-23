import { useState } from "react";
import { Activity, Download } from "lucide-react";
import { validateNumberField } from "../../utils/validators";
import Button from "../ui/Button";
import Input from "../ui/Input";

const initialFrom = (features, preset = {}) =>
  Object.fromEntries(features.map((f) => [f.name, preset[f.name] ?? (f.type === "binary" ? false : "")]));

export default function PredictionForm({ features, preset, onSubmit, submitting, onFillFromRecord, fillLoading }) {
  const [values, setValues] = useState(() => initialFrom(features, preset));
  const [errors, setErrors] = useState({});

  // when parent supplies a new preset (e.g. "fill from latest record"), merge it in
  const [lastPreset, setLastPreset] = useState(preset);
  if (preset !== lastPreset) {
    setLastPreset(preset);
    setValues((v) => ({ ...v, ...initialFrom(features, preset) }));
  }

  const numeric = features.filter((f) => f.type === "number");
  const binary = features.filter((f) => f.type === "binary");

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    numeric.forEach((f) => {
      const err = validateNumberField(values[f.name], { min: f.min, max: f.max, label: f.label, required: f.required });
      if (err) errs[f.name] = err;
    });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const payload = {};
    numeric.forEach((f) => { payload[f.name] = values[f.name] === "" ? null : Number(values[f.name]); });
    binary.forEach((f) => { payload[f.name] = !!values[f.name]; });
    onSubmit(payload);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500"><span className="text-red-500">*</span> required. Optional values left blank are handled automatically, but fewer inputs mean a less certain estimate.</p>
        {onFillFromRecord && (
          <Button type="button" variant="secondary" size="sm" icon={Download} loading={fillLoading} onClick={onFillFromRecord}>
            Fill from my latest record
          </Button>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {numeric.map((f) => (
          <Input
            key={f.name} label={f.label} unit={f.unit} type="number" step="any" inputMode="decimal"
            required={f.required} min={f.min} max={f.max} value={values[f.name]}
            onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} error={errors[f.name]}
          />
        ))}
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-800">Symptoms & history</legend>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {binary.map((f) => (
            <label key={f.name} className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5 text-sm hover:bg-slate-50">
              <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                checked={!!values[f.name]} onChange={(e) => setValues({ ...values, [f.name]: e.target.checked })} />
              {f.label}
            </label>
          ))}
        </div>
      </fieldset>
      <Button type="submit" size="lg" icon={Activity} loading={submitting}>Get screening estimate</Button>
    </form>
  );
}
