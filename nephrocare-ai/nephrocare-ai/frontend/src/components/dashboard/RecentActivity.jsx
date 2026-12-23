import Card from "../ui/Card";

export default function RecentActivity({ title = "Recent", items = [], empty = "Nothing here yet" }) {
  return (
    <Card title={title}>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">{empty}</p>
      ) : (
        <ul className="divide-y divide-slate-200">
          {items.map((it) => (
            <li key={it.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-800">{it.title}</p>
                {it.subtitle && <p className="truncate text-xs text-slate-500">{it.subtitle}</p>}
              </div>
              <div className="shrink-0 text-right">{it.badge}{it.time && <p className="mt-0.5 text-xs text-slate-400">{it.time}</p>}</div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
