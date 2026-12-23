import Badge from "../ui/Badge";

const MAP = {
  normal: { color: "green", label: "Typical" },
  high: { color: "red", label: "Above" },
  low: { color: "amber", label: "Below" },
};

export default function HealthStatusBadge({ status }) {
  if (!status || !MAP[status]) return null;
  return <Badge color={MAP[status].color}>{MAP[status].label}</Badge>;
}
