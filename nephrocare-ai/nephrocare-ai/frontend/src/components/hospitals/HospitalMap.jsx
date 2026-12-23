import { GOOGLE_MAPS_EMBED_KEY } from "../../utils/constants";

/** Shows the selected hospital. Uses Google Maps Embed when a (referrer-restricted) key is configured, else OpenStreetMap. */
export default function HospitalMap({ hospital }) {
  if (!hospital || hospital.latitude == null || hospital.longitude == null) {
    return (
      <div className="grid h-72 place-items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
        Select a hospital with a known location to see it on the map.
      </div>
    );
  }
  const { latitude: lat, longitude: lng } = hospital;
  const src = GOOGLE_MAPS_EMBED_KEY
    ? `https://www.google.com/maps/embed/v1/place?key=${GOOGLE_MAPS_EMBED_KEY}&q=${lat},${lng}&zoom=15`
    : `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.01}%2C${lat - 0.007}%2C${lng + 0.01}%2C${lat + 0.007}&layer=mapnik&marker=${lat}%2C${lng}`;
  return (
    <iframe title={`Map showing ${hospital.name}`} src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
      className="h-72 w-full rounded-xl border border-slate-200 lg:h-full lg:min-h-[24rem]" />
  );
}
