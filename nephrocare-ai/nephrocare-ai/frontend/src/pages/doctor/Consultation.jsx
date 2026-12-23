import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as appointmentService from "../../services/appointmentService";

export default function Consultation() {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const { success, error } = useNotifications();
  const [v, setV] = useState({ notes: "", diagnosis_summary: "", advice: "", follow_up_date: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // load existing notes (404 just means none recorded yet)
  useEffect(() => {
    let active = true;
    appointmentService.getConsultation(appointmentId)
      .then((c) => active && setV({ notes: c.notes || "", diagnosis_summary: c.diagnosis_summary || "", advice: c.advice || "", follow_up_date: c.follow_up_date || "" }))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [appointmentId]);

  const set = (e) => setV({ ...v, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (v.notes.trim().length < 3) errs.notes = "Enter your consultation notes";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await appointmentService.saveConsultation(appointmentId, {
        notes: v.notes.trim(), diagnosis_summary: v.diagnosis_summary.trim() || null, advice: v.advice.trim() || null,
        follow_up_date: v.follow_up_date || null,
      });
      success("Consultation saved");
      navigate("/doctor/appointments");
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Consultation notes" subtitle="Visible to the patient for this appointment."
        actions={<Link to="/doctor/appointments"><Button variant="secondary" icon={ArrowLeft}>Back</Button></Link>} />
      <Card>
        {loading ? <LoadingSpinner /> : (
          <form onSubmit={submit} noValidate className="space-y-4">
            <Input label="Consultation notes" name="notes" as="textarea" rows={6} maxLength={5000} value={v.notes} onChange={set} error={errors.notes} required />
            <Input label="Assessment summary" name="diagnosis_summary" as="textarea" rows={3} maxLength={2000} value={v.diagnosis_summary} onChange={set} />
            <Input label="Advice / plan" name="advice" as="textarea" rows={3} maxLength={2000} value={v.advice} onChange={set} />
            <Input label="Follow-up date" name="follow_up_date" type="date" className="max-w-xs" value={v.follow_up_date} onChange={set} />
            <Button type="submit" icon={Save} loading={saving}>Save consultation</Button>
          </form>
        )}
      </Card>
    </>
  );
}
