import { RISK_LEVELS } from "../../utils/constants";
import { formatDateTime, formatPercent } from "../../utils/formatters";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Table from "../ui/Table";

export default function PredictionHistory({ items, onSelect }) {
  const columns = [
    { key: "created_at", header: "Date", render: (p) => formatDateTime(p.created_at) },
    { key: "probability", header: "Estimate", render: (p) => <strong>{formatPercent(p.probability)}</strong> },
    { key: "risk_level", header: "Level", render: (p) => <Badge color={RISK_LEVELS[p.risk_level].color}>{RISK_LEVELS[p.risk_level].label}</Badge> },
    { key: "model_name", header: "Model", render: (p) => `${p.model_name} (${p.model_version})` },
  ];
  if (onSelect) columns.push({ key: "view", header: "", render: (p) => <Button size="sm" variant="secondary" onClick={() => onSelect(p)}>View details</Button> });
  return <Table columns={columns} rows={items} empty="You haven't run a screening yet" />;
}
