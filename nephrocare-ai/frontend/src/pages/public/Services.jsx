import { Link } from "react-router-dom";
import PageHeader from "../../components/common/PageHeader";
import Button from "../../components/ui/Button";

const SERVICES = [
  ["CKD screening", "An estimate from routine lab values, with the factors behind it"],
  ["Health records and trends", "Log each test and plot it against the typical range"],
  ["Medical reports", "Upload, view and download your lab PDFs and scans"],
  ["Doctor appointments", "Request, reschedule or cancel with a verified nephrologist"],
  ["Hospital finder", "Search by location. Dialysis is shown only where verified"],
  ["Emergency help", "Red-flag symptom rules and a direct line to 112"],
  ["AI health assistant", "Plain-language answers on kidney health, in English, Hindi and Telugu"],
];

export default function Services() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-14">
      <PageHeader title="What you can do here" subtitle="Seven tools, one record" />
      <ul className="divide-y divide-slate-200 border-y border-slate-200">
        {SERVICES.map(([title, text], i) => (
          <li key={title} className="grid gap-1 py-5 md:grid-cols-[4rem_16rem_1fr] md:gap-8">
            <span className="font-mono text-sm text-slate-500">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="font-medium text-slate-900">{title}</h3>
            <p className="text-slate-600">{text}</p>
          </li>
        ))}
      </ul>
      <div className="mt-8"><Link to="/register"><Button size="lg">Create an account</Button></Link></div>
    </div>
  );
}
