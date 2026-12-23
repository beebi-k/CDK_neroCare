import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import Card from "../ui/Card";

/** A plain list of destinations. The label says it all, so there are no icon tiles. */
export default function QuickActions({ actions, title = "Go to" }) {
  return (
    <Card title={title} padded={false}>
      <ul className="divide-y divide-slate-200">
        {actions.map(({ to, label, description }) => (
          <li key={to}>
            <Link to={to} className="group flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-slate-50">
              <span>
                <span className="block text-sm text-slate-900">{label}</span>
                {description && <span className="block text-xs text-slate-500">{description}</span>}
              </span>
              <ArrowUpRight size={16} className="text-slate-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-slate-700" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
