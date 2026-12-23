import { useState } from "react";
import { Info } from "lucide-react";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import PredictionForm from "../../components/prediction/PredictionForm";
import PredictionHistory from "../../components/prediction/PredictionHistory";
import PredictionResult from "../../components/prediction/PredictionResult";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import useApi from "../../hooks/useApi";
import useAuth from "../../hooks/useAuth";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as healthService from "../../services/healthService";
import * as predictionService from "../../services/predictionService";
import { ageFromDob } from "../../utils/dateUtils";
import { formatPercent } from "../../utils/formatters";

export default function CKDPrediction() {
  const { user } = useAuth();
  const { success, error, info } = useNotifications();
  const model = useApi(predictionService.getModelInfo);
  const history = useApi(predictionService.getHistory);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [preset, setPreset] = useState({});
  const [filling, setFilling] = useState(false);

  const submit = async (features) => {
    setSubmitting(true);
    try {
      const res = await predictionService.predict(features);
      setResult(res);
      success("Screening estimate ready");
      history.execute();
      setTimeout(() => document.getElementById("prediction-result")?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const fillFromRecord = async () => {
    setFilling(true);
    try {
      const rec = await healthService.getLatestRecord();
      const next = {};
      const age = ageFromDob(user.patient?.date_of_birth);
      if (age) next.age = age;
      if (rec) {
        ["systolic_bp", "blood_glucose", "blood_urea", "serum_creatinine", "sodium", "potassium", "hemoglobin"].forEach((k) => {
          if (rec[k] !== null && rec[k] !== undefined) next[k] = rec[k];
        });
      }
      if (!rec && !age) info("No saved record or date of birth found yet.");
      else info("Filled from your saved data. Check the values and add anything missing.");
      setPreset(next);
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setFilling(false);
    }
  };

  if (model.loading) return <LoadingSpinner />;
  if (model.error) return <ErrorMessage message={model.error} onRetry={() => model.execute()} />;
  const info_ = model.data;
  const m = info_.metrics;

  return (
    <>
      <PageHeader title="CKD screening" subtitle="Enter your latest results to get a machine-learning screening estimate." />
      {info_.data_source === "synthetic" && (
        <div role="alert" className="mb-5 flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <Info className="mt-0.5 shrink-0" size={18} aria-hidden />
          <p>{info_.data_note}</p>
        </div>
      )}
      <div className="space-y-6">
        <Card title="Your values">
          <PredictionForm features={info_.features} preset={preset} onSubmit={submit} submitting={submitting} onFillFromRecord={fillFromRecord} fillLoading={filling} />
        </Card>

        <div id="prediction-result"><PredictionResult result={result} /></div>

        <Card title="Previous screenings">
          {history.loading ? <LoadingSpinner /> : (
            <PredictionHistory items={history.data || []} onSelect={(p) => { setResult(p); document.getElementById("prediction-result")?.scrollIntoView({ behavior: "smooth" }); }} />
          )}
        </Card>

        <Card title="About this model" subtitle={`${info_.model_name} · ${info_.model_version}`}>
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge color="brand">ROC-AUC {m.roc_auc.toFixed(3)}</Badge>
            <Badge color="brand">Recall {formatPercent(m.recall)}</Badge>
            <Badge color="brand">Specificity {formatPercent(m.specificity)}</Badge>
            <Badge color="brand">Precision {formatPercent(m.precision)}</Badge>
            <Badge>Held-out test set: {m.test_size}</Badge>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Metrics come from a held-out test set during training{info_.data_source === "synthetic" ? " on synthetic data and say nothing about real-world performance" : ""}.
            The model is a screening aid; it cannot diagnose kidney disease and may be wrong.
          </p>
        </Card>
      </div>
    </>
  );
}
