import PageHeader from "../../components/common/PageHeader";

export default function About() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <PageHeader title="About NephroCare AI" subtitle="AI-Powered Chronic Kidney Disease Prediction, Monitoring and Healthcare Assistance System" />
      <div className="space-y-4 text-slate-700">
        <p>Chronic kidney disease often progresses silently. NephroCare AI was built to help people notice warning signs earlier, keep their results organised, and reach the right specialist faster.</p>
        <h2 className="pt-2 text-lg font-medium text-slate-900">What the screening model does</h2>
        <p>The screening feature uses a machine-learning model trained on routine clinical values and explains each estimate with SHAP. It returns a probability and the factors that influenced it. It is a decision-support aid only; it never gives a diagnosis and a low estimate does not rule out kidney disease.</p>
        <h2 className="pt-2 text-lg font-medium text-slate-900">Privacy & safety</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Your records are visible only to you. Doctors see them only for appointments where you chose to share.</li>
          <li>Doctors are verified by an administrator before they can use the platform.</li>
          <li>Emergency guidance uses fixed safety rules, independent of the ML model.</li>
          <li>The AI assistant gives general education and never prescribes or diagnoses.</li>
        </ul>
      </div>
    </div>
  );
}
