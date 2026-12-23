import { useCallback, useEffect, useState } from "react";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import HospitalCard from "../../components/hospitals/HospitalCard";
import HospitalFilters from "../../components/hospitals/HospitalFilters";
import HospitalMap from "../../components/hospitals/HospitalMap";
import Button from "../../components/ui/Button";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as hospitalService from "../../services/hospitalService";

const INITIAL = { q: "", city: "", dialysis: false, nephrology: false, emergency: false };

export default function FindHospitals() {
  const { info } = useNotifications();
  const [filters, setFilters] = useState(INITIAL);
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const [hospitals, setHospitals] = useState([]);
  const [google, setGoogle] = useState({ items: [], error: null, loading: false });
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const search = useCallback(async (f, c) => {
    setLoading(true);
    setError(null);
    try {
      const params = { ...(f.q && { q: f.q }), ...(f.city && { city: f.city }), ...(f.dialysis && { dialysis: true }),
        ...(f.nephrology && { nephrology: true }), ...(f.emergency && { emergency: true }), ...(c && { lat: c.lat, lng: c.lng }) };
      const data = await hospitalService.searchHospitals(params);
      setHospitals(data);
      setSelected((cur) => cur && data.find((h) => h.id === cur.id) ? cur : data.find((h) => h.latitude != null) || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { search(INITIAL, null); }, [search]);

  const useLocation = () => {
    if (!navigator.geolocation) {
      setLocationMessage("Location is not supported by this browser. Search by city instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(c);
        setLocating(false);
        setLocationMessage("Sorted by distance from your location.");
        search(filters, c);
      },
      (err) => {
        setLocating(false);
        setLocationMessage(err.code === 1
          ? "Location permission denied. You can still search by name or city."
          : "Couldn't determine your location. Search by name or city instead.");
      },
      { timeout: 10000 }
    );
  };

  const loadGoogle = async () => {
    if (!coords) return;
    setGoogle({ items: [], error: null, loading: true });
    try {
      const items = await hospitalService.nearbyGoogle(coords.lat, coords.lng, 10);
      setGoogle({ items, error: null, loading: false });
      if (!items.length) info("Google Maps returned no results nearby.");
    } catch (err) {
      setGoogle({ items: [], error: getErrorMessage(err), loading: false });
    }
  };

  return (
    <>
      <PageHeader title="Find hospitals" subtitle="Kidney-care centres from our verified directory. Services are only shown as available when an administrator has verified them." />
      <HospitalFilters values={filters} onChange={setFilters} onSearch={() => search(filters, coords)} onUseLocation={useLocation} locating={locating} locationMessage={locationMessage} />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          {loading ? <LoadingSpinner /> : error ? <ErrorMessage message={error} onRetry={() => search(filters, coords)} /> : hospitals.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
              No hospitals match your search. Try removing filters or searching another city.
            </div>
          ) : hospitals.map((h) => <HospitalCard key={h.id} hospital={h} selected={selected?.id === h.id} onSelect={setSelected} />)}

          <div className="rounded-xl border border-slate-200 bg-surface p-4">
            <p className="text-sm font-medium text-slate-800">Search Google Maps near me</p>
            <p className="mb-3 text-xs text-slate-500">Live results from Google Maps. These are not verified for dialysis or nephrology services — please call to confirm.</p>
            <Button variant="secondary" size="sm" disabled={!coords} loading={google.loading} onClick={loadGoogle}>
              {coords ? "Search nearby on Google Maps" : "Enable “Use my location” first"}
            </Button>
            {google.error && <div className="mt-3"><ErrorMessage message={google.error} /></div>}
            <div className="mt-3 space-y-3">
              {google.items.map((g) => <HospitalCard key={g.place_id} hospital={g} selected={selected?.place_id === g.place_id} onSelect={setSelected} />)}
            </div>
          </div>
        </div>
        <div className="lg:sticky lg:top-6 lg:self-start"><HospitalMap hospital={selected} /></div>
      </div>
    </>
  );
}
