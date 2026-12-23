import { Briefcase, CalendarPlus, GraduationCap, MapPin } from "lucide-react";
import { initials } from "../../utils/formatters";
import Badge from "../ui/Badge";
import Button from "../ui/Button";

export default function DoctorCard({ doctor, onBook }) {
  return (
    <article className="flex flex-col rounded-xl border border-slate-200 bg-surface p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-100 font-medium text-brand-700">{initials(doctor.full_name)}</span>
        <div className="min-w-0">
          <h3 className="truncate font-medium text-slate-900">{doctor.full_name}</h3>
          <p className="text-sm text-slate-500">{doctor.specialization}</p>
          <Badge color="green" className="mt-1">Verified by administrator</Badge>
        </div>
      </div>
      <ul className="mt-4 space-y-1.5 text-sm text-slate-600">
        <li className="flex gap-2"><GraduationCap size={16} className="mt-0.5 shrink-0 text-slate-400" aria-hidden />{doctor.qualifications}</li>
        <li className="flex gap-2"><Briefcase size={16} className="mt-0.5 shrink-0 text-slate-400" aria-hidden />{doctor.experience_years} years experience{doctor.hospital_affiliation ? ` · ${doctor.hospital_affiliation}` : ""}</li>
        {doctor.city && <li className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-slate-400" aria-hidden />{doctor.city}</li>}
      </ul>
      {doctor.bio && <p className="mt-3 line-clamp-3 text-sm text-slate-500">{doctor.bio}</p>}
      <Button className="mt-5" icon={CalendarPlus} onClick={() => onBook(doctor)}>Request appointment</Button>
    </article>
  );
}
