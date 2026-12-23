import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Hospital, PhoneCall, Siren } from "lucide-react";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import useApi from "../../hooks/useApi";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as emergencyService from "../../services/emergencyService";
import { formatDateTime } from "../../utils/formatters";
import { validateNumberField } from "../../utils/validators";

const SEV = {
  emergency: { box: "border-red-300 bg-red-50 text-red-900", badge: "red", label: "Emergency" },
  urgent: { box: "border-orange-300 bg-orange-50 text-orange-900", badge: "amber", label: "Urgent" },
  monitor: { box: "border-amber-300 bg-amber-50 text-amber-900", badge: "amber", label: "See a doctor" },
  none: { box: "border-slate-300 bg-slate-50 text-slate-800", badge: "slate", label: "Not ruled out" },
};

export default function Emergency() {
  const { error } = useNotifications();
  const contacts = useApi(emergencyService.getContacts);
  const symptoms = useApi(emergencyService.getSymptoms);
  const history = useApi(emergencyService.getHistory);
  const [selected, setSelected] = useState([]);
  const [vitals, setVitals] = useState({ systolic_bp: "", potassium: "" });
  const [errors, setErrors] = useState({});
  const [coords, setCoords] = useState(null);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // best-effort location, only attached to the emergency record; denial is fine
    navigator.geolocation?.getCurrentPosition(
      (p) => setCoords({ latitude: p.coords.latitude, longitude: p.coords.longitude }),
      () => {}, { timeout: 5000 }
    );
  }, []);

  const toggle = (key) => setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    const a = validateNumberField(vitals.systolic_bp, { min: 50, max: 300, label: "Systolic BP" });
    const b = validateNumberField(vitals.potassium, { min: 1.5, max: 9, label: "Potassium" });
    if (a) errs.systolic_bp = a;
    if (b) errs.potassium = b;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      const res = await emergencyService.screen({
        symptoms: selected, systolic_bp: vitals.systolic_bp ? Number(vitals.systolic_bp) : null,
        potassium: vitals.potassium ? Number(vitals.potassium) : null, ...(coords || {}),
      });
      setResult(res);
      history.execute();
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const groups = [
    ["emergency", "Call 112 immediately if you have any of these"],
    ["urgent", "Needs medical attention today"],
    ["monitor", "Common kidney-related symptoms"],
  ];

  return (
    <>
      <PageHeader title="Emergency assistance" subtitle="Red-flag symptom check based on fixed safety rules. It does not use the ML model." />

      <section className="mb-6 rounded-xl border-2 border-red-300 bg-red-50 p-5" aria-label="Emergency numbers">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-lg font-medium text-red-800"><Siren aria-hidden /> In an emergency, call 112</p>
            <p className="text-sm text-red-700">India's national emergency number. Do not wait for an online result if you feel seriously unwell.</p>
          </div>
          <a href="tel:112"><Button variant="danger" size="lg" icon={PhoneCall}>Call 112</Button></a>
        </div>
        {contacts.data && (
          <ul className="mt-4 grid gap-2 sm:grid-cols-3">
            {contacts.data.numbers.map((n) => (
              <li key={n.number} className="rounded-lg bg-surface p-3 text-sm">
                <a href={`tel:${n.number}`} className="text-lg font-medium text-red-700">{n.number}</a>
                <p className="font-medium text-slate-800">{n.label}</p>
                <p className="text-xs text-slate-500">{n.note}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <form onSubmit={submit} noValidate className="space-y-5 lg:col-span-3">
          <Card title="What are you experiencing?">
            {symptoms.loading ? <LoadingSpinner /> : symptoms.error ? <ErrorMessage message={symptoms.error} /> : (
              <div className="space-y-5">
                {groups.map(([sev, title]) => (
                  <fieldset key={sev}>
                    <legend className="mb-2 text-sm font-medium text-slate-800">{title}</legend>
                    <div className="space-y-1.5">
                      {symptoms.data.filter((s) => s.severity === sev).map((s) => (
                        <label key={s.key} className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50">
                          <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500" checked={selected.includes(s.key)} onChange={() => toggle(s.key)} />
                          {s.label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Latest systolic BP (optional)" type="number" unit="mmHg" value={vitals.systolic_bp} onChange={(e) => setVitals({ ...vitals, systolic_bp: e.target.value })} error={errors.systolic_bp} />
                  <Input label="Latest potassium (optional)" type="number" step="0.1" unit="mmol/L" value={vitals.potassium} onChange={(e) => setVitals({ ...vitals, potassium: e.target.value })} error={errors.potassium} />
                </div>
                <Button type="submit" loading={submitting} icon={Siren}>Check my symptoms</Button>
              </div>
            )}
          </Card>
        </form>

        <div className="space-y-6 lg:col-span-2">
          {result && (() => {
            const s = SEV[result.severity];
            return (
              <div className={`rounded-xl border-2 p-5 ${s.box}`} role="alert">
                <Badge color={s.badge}>{s.label}</Badge>
                <h2 className="mt-2 text-lg font-medium">{result.title}</h2>
                <p className="mt-1 text-sm">{result.advice}</p>
                {result.matched.length > 0 && (
                  <ul className="mt-3 list-disc space-y-0.5 pl-5 text-sm">{result.matched.map((m) => <li key={m.key}>{m.label}</li>)}</ul>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <a href="tel:112"><Button variant="danger" icon={PhoneCall}>Call 112</Button></a>
                  <Link to="/patient/find-hospitals"><Button variant="secondary" icon={Hospital}>Find nearby hospitals</Button></Link>
                </div>
                <p className="mt-3 text-xs opacity-80">{result.disclaimer}</p>
              </div>
            );
          })()}
          <Card title="Previous checks">
            {history.loading ? <LoadingSpinner /> : (history.data || []).length === 0 ? (
              <p className="text-sm text-slate-500">No emergency checks recorded.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm">
                {history.data.slice(0, 8).map((h) => (
                  <li key={h.id} className="flex items-center justify-between py-2">
                    <span>{formatDateTime(h.created_at)}</span>
                    <Badge color={SEV[h.severity]?.badge || "slate"}>{SEV[h.severity]?.label || h.severity}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
