import { initials } from "../../utils/formatters";
import Badge from "../ui/Badge";
import Card from "../ui/Card";

const STATUS = {
  approved: { color: "green", label: "Verified" },
  pending: { color: "amber", label: "Verification pending" },
  rejected: { color: "red", label: "Not approved" },
};

export default function DoctorProfileCard({ user }) {
  const d = user.doctor;
  const st = STATUS[d.verification_status];
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-brand-100 text-xl font-medium text-brand-700">{initials(user.full_name)}</span>
        <div className="flex-1">
          <h2 className="text-lg font-medium text-slate-900">{user.full_name}</h2>
          <p className="text-sm text-slate-500">{d.specialization} · {d.experience_years} yrs</p>
          <p className="text-sm text-slate-500">Reg. no. {d.registration_number}</p>
        </div>
        <Badge color={st.color}>{st.label}</Badge>
      </div>
      {d.verification_note && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">Administrator note: {d.verification_note}</p>}
    </Card>
  );
}
