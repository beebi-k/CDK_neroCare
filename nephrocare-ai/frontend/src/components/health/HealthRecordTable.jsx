import { Pencil, Trash2 } from "lucide-react";
import { formatDateTime, formatNumber } from "../../utils/formatters";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Table from "../ui/Table";

export default function HealthRecordTable({ records, onEdit, onDelete, readOnly = false }) {
  const columns = [
    { key: "measured_at", header: "Date", render: (r) => <span className="whitespace-nowrap">{formatDateTime(r.measured_at)}</span> },
    { key: "bp", header: "BP (mmHg)", render: (r) => (r.systolic_bp ? `${r.systolic_bp}/${r.diastolic_bp ?? "—"}` : "—") },
    { key: "serum_creatinine", header: "Creatinine", render: (r) => formatNumber(r.serum_creatinine, 2) },
    { key: "egfr", header: "eGFR", render: (r) => (
      <span className="whitespace-nowrap">{formatNumber(r.egfr)} {r.ckd_stage && <Badge color="brand">{r.ckd_stage}</Badge>}</span>
    ) },
    { key: "blood_urea", header: "Urea", render: (r) => formatNumber(r.blood_urea) },
    { key: "blood_glucose", header: "Glucose", render: (r) => formatNumber(r.blood_glucose, 0) },
    { key: "hemoglobin", header: "Hb", render: (r) => formatNumber(r.hemoglobin) },
    { key: "sodium", header: "Na", render: (r) => formatNumber(r.sodium) },
    { key: "potassium", header: "K", render: (r) => formatNumber(r.potassium) },
    { key: "urine_albumin", header: "Urine alb.", render: (r) => formatNumber(r.urine_albumin) },
    { key: "weight_kg", header: "Wt (kg)", render: (r) => formatNumber(r.weight_kg) },
  ];
  if (!readOnly) {
    columns.push({
      key: "actions", header: "", render: (r) => (
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" aria-label="Edit record" onClick={() => onEdit(r)}><Pencil size={15} /></Button>
          <Button size="sm" variant="ghost" aria-label="Delete record" className="text-red-600" onClick={() => onDelete(r)}><Trash2 size={15} /></Button>
        </div>
      ),
    });
  }
  return <Table columns={columns} rows={records} empty="No health records yet" />;
}
