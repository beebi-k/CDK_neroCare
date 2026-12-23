import { Ambulance, Droplets, MapPin, Navigation, Phone, ShieldCheck, ShieldQuestion } from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";

/** Handles both admin-curated hospitals and live Google Places results (source === 'google'). */
export default function HospitalCard({ hospital: h, selected, onSelect }) {
  const isGoogle = h.source === "google";
  return (
    <article className={`rounded-xl border bg-surface p-4 transition-colors ${selected ? "border-slate-900" : "border-slate-200"}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-medium text-slate-900">{h.name}</h3>
          <p className="mt-0.5 flex items-start gap-1.5 text-sm text-slate-500"><MapPin size={14} className="mt-0.5 shrink-0" aria-hidden />{h.address}{h.city ? `, ${h.city}` : ""}</p>
        </div>
        {h.distance_km !== null && h.distance_km !== undefined && <Badge color="brand">{h.distance_km} km</Badge>}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {!isGoogle && h.services_verified ? (
          <>
            <Badge color="green"><ShieldCheck size={12} className="mr-1" aria-hidden />Services verified</Badge>
            {h.has_nephrology && <Badge color="blue">Nephrology</Badge>}
            {h.has_dialysis && <Badge color="blue"><Droplets size={12} className="mr-1" aria-hidden />Dialysis</Badge>}
            {h.emergency_available && <Badge color="red"><Ambulance size={12} className="mr-1" aria-hidden />Emergency</Badge>}
          </>
        ) : (
          <Badge color="slate"><ShieldQuestion size={12} className="mr-1" aria-hidden />Services not verified — please call to confirm</Badge>
        )}
        {isGoogle && <Badge>Google Maps result</Badge>}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {onSelect && <Button size="sm" variant="secondary" icon={MapPin} onClick={() => onSelect(h)}>Show on map</Button>}
        {h.directions_url && (
          <a href={h.directions_url} target="_blank" rel="noopener noreferrer"><Button size="sm" icon={Navigation}>Directions</Button></a>
        )}
        {h.phone && <a href={`tel:${h.phone.replace(/\s/g, "")}`}><Button size="sm" variant="secondary" icon={Phone}>{h.phone}</Button></a>}
      </div>
    </article>
  );
}
