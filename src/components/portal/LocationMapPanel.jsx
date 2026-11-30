import { useMemo, useState } from 'react';
import {
  MapPin,
  Navigation,
  ExternalLink,
  AlertCircle,
  Search,
} from 'lucide-react';
import { getSeverityStyle, getStatusStyle } from '../../utils/badgeStyles';
import { buildOsmUrl, calculateDistanceKm } from '../../utils/geo';

const RADIUS_OPTIONS = [2, 5, 10, 25, 100];

export default function LocationMapPanel({ grievances, onSelectGrievance }) {
  const [locationFilter, setLocationFilter] = useState('');
  const [userCoords, setUserCoords] = useState(null);
  const [radiusKm, setRadiusKm] = useState(10);
  const [gpsStatus, setGpsStatus] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [selectedPinId, setSelectedPinId] = useState(null);

  const requestMyGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation is not supported by this browser.');
      return;
    }
    setGpsLoading(true);
    setGpsStatus('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setGpsLoading(false);
        setGpsStatus('GPS location active for nearby filtering.');
      },
      (err) => {
        setGpsLoading(false);
        setGpsStatus(
          err.code === 1
            ? 'Location permission denied. Showing text-based location filter instead.'
            : 'Unable to determine current GPS coordinates. Showing all mapped records.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const textFiltered = useMemo(() => {
    const q = locationFilter.trim().toLowerCase();
    if (!q) return grievances;
    return grievances.filter(
      (g) =>
        (g.location ?? '').toLowerCase().includes(q) ||
        (g.department ?? '').toLowerCase().includes(q) ||
        (g.summary ?? '').toLowerCase().includes(q)
    );
  }, [grievances, locationFilter]);

  const mappedGrievances = useMemo(() => {
    const withCoords = textFiltered.filter(
      (g) =>
        g.coordinates &&
        typeof g.coordinates.lat === 'number' &&
        typeof g.coordinates.lng === 'number'
    );

    return withCoords
      .map((g) => ({
        ...g,
        distanceKm: userCoords
          ? calculateDistanceKm(userCoords, g.coordinates)
          : null,
      }))
      .filter((g) =>
        userCoords && g.distanceKm !== null ? g.distanceKm <= radiusKm : true
      );
  }, [textFiltered, userCoords, radiusKm]);

  const unmappedGrievances = useMemo(
    () =>
      textFiltered.filter(
        (g) =>
          !g.coordinates ||
          typeof g.coordinates.lat !== 'number' ||
          typeof g.coordinates.lng !== 'number'
      ),
    [textFiltered]
  );

  const pinBounds = useMemo(() => {
    const points = mappedGrievances.map((g) => g.coordinates);
    if (userCoords) points.push(userCoords);
    if (points.length === 0) return null;

    const lats = points.map((p) => p.lat);
    const lngs = points.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const latSpan = Math.max(maxLat - minLat, 0.02);
    const lngSpan = Math.max(maxLng - minLng, 0.02);

    return {
      minLat: minLat - latSpan * 0.15,
      maxLat: maxLat + latSpan * 0.15,
      minLng: minLng - lngSpan * 0.15,
      maxLng: maxLng + lngSpan * 0.15,
    };
  }, [mappedGrievances, userCoords]);

  const projectPoint = (coords) => {
    if (!pinBounds) return { x: 50, y: 50 };
    const x =
      ((coords.lng - pinBounds.minLng) /
        (pinBounds.maxLng - pinBounds.minLng)) *
      100;
    const y =
      (1 -
        (coords.lat - pinBounds.minLat) /
          (pinBounds.maxLat - pinBounds.minLat)) *
      100;
    return {
      x: Math.max(6, Math.min(94, x)),
      y: Math.max(8, Math.min(92, y)),
    };
  };

  const selectedGrievance =
    mappedGrievances.find((g) => g.id === selectedPinId) ??
    mappedGrievances[0] ??
    null;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Complaint Location &amp; Nearby Map
            </h2>
            <p className="text-xs text-slate-500">
              Plots grievances that include verified browser GPS coordinates
              (never fabricated).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="Filter by area/hub..."
                className="rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={gpsLoading}
              onClick={requestMyGps}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
            >
              <Navigation className="h-3.5 w-3.5" />
              {gpsLoading ? 'Locating...' : 'Filter Nearby (GPS)'}
            </button>

            {userCoords && (
              <select
                aria-label="Nearby radius in kilometers"
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                {RADIUS_OPTIONS.map((km) => (
                  <option key={km} value={km}>
                    Within {km} km
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {gpsStatus && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-indigo-600" />
            <span>{gpsStatus}</span>
            {userCoords && (
              <button
                type="button"
                onClick={() => {
                  setUserCoords(null);
                  setGpsStatus('');
                }}
                className="ml-auto font-semibold text-indigo-600 hover:underline"
              >
                Clear GPS
              </button>
            )}
          </div>
        )}

        {/* Coordinate Map Canvas */}
        {mappedGrievances.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
            <MapPin className="mx-auto h-6 w-6 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-700">
              No GPS-tagged complaints match the current filter.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Submit a grievance with &ldquo;Capture Current GPS Location&rdquo;
              enabled to plot live pins here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="relative h-72 overflow-hidden rounded-xl border border-slate-200 bg-linear-to-br from-slate-100 via-indigo-50/40 to-emerald-50/30 lg:col-span-7">
              {/* Coordinate grid lines */}
              <div
                className="pointer-events-none absolute inset-0 opacity-30"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />

              {userCoords && (
                <div
                  style={{
                    left: `${projectPoint(userCoords).x}%`,
                    top: `${projectPoint(userCoords).y}%`,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                  title="Your current GPS position"
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-sky-600 ring-4 ring-sky-200" />
                </div>
              )}

              {mappedGrievances.map((item) => {
                const pos = projectPoint(item.coordinates);
                const isSelected = selectedGrievance?.id === item.id;
                const pinColor =
                  item.severity === 'High'
                    ? 'bg-rose-600 ring-rose-200'
                    : item.severity === 'Medium'
                      ? 'bg-amber-500 ring-amber-200'
                      : 'bg-emerald-600 ring-emerald-200';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedPinId(item.id)}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-1.5 text-white shadow-md transition-transform ${pinColor} ${
                      isSelected ? 'scale-125 ring-4' : 'ring-2 hover:scale-110'
                    }`}
                    aria-label={`Select location marker for ${item.complaintCode ?? item.id}`}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                  </button>
                );
              })}

              <div className="absolute right-2 bottom-2 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-2xs">
                {mappedGrievances.length} GPS marker
                {mappedGrievances.length === 1 ? '' : 's'} plotted
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 lg:col-span-5">
              {selectedGrievance && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-indigo-600">
                      {selectedGrievance.complaintCode ?? selectedGrievance.id}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${getSeverityStyle(
                          selectedGrievance.severity
                        )}`}
                      >
                        {selectedGrievance.severity}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${getStatusStyle(
                          selectedGrievance.status
                        )}`}
                      >
                        {selectedGrievance.status}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {selectedGrievance.summary}
                  </p>
                  <p className="text-xs text-slate-600">
                    <strong>Location:</strong> {selectedGrievance.location} (
                    {selectedGrievance.coordinates.lat},{' '}
                    {selectedGrievance.coordinates.lng})
                  </p>
                  {selectedGrievance.distanceKm !== null && (
                    <p className="text-xs font-medium text-indigo-700">
                      Distance from you: {selectedGrievance.distanceKm} km
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectGrievance(selectedGrievance)}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      Inspect Details
                    </button>
                    <a
                      href={buildOsmUrl(selectedGrievance.coordinates)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      OpenStreetMap
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Text-only location records without GPS coordinates */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h3 className="text-sm font-semibold text-slate-900">
          Location-Filtered Complaints Without GPS Coordinates (
          {unmappedGrievances.length})
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {unmappedGrievances.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectGrievance(item)}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left hover:border-indigo-200 hover:bg-white"
            >
              <p className="text-xs font-bold text-indigo-600">
                {item.complaintCode ?? item.id} • {item.location || 'Unspecified'}
              </p>
              <p className="mt-1 line-clamp-1 text-xs font-medium text-slate-800">
                {item.summary}
              </p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
