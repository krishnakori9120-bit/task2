import { useEffect, useState } from 'react';
import {
  X,
  Send,
  AlertCircle,
  ImagePlus,
  Trash2,
  MapPin,
} from 'lucide-react';

const DEFAULT_DEPARTMENTS = [
  'Billing & Refunds',
  'Authentication',
  'Customer Support',
  'Logistics',
  'Operations',
];

const SEVERITIES = ['High', 'Medium', 'Low'];
const ALLOWED_MIME = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_FILE_BYTES = 350 * 1024;

const INITIAL_FORM = {
  title: '',
  description: '',
  department: 'Billing & Refunds',
  category: '',
  location: '',
  severity: 'Medium',
  reporterName: '',
};

export default function SubmitGrievanceModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  submitError,
  departments = DEFAULT_DEPARTMENTS,
  defaultReporterName = '',
}) {
  const [form, setForm] = useState({
    ...INITIAL_FORM,
    reporterName: defaultReporterName,
  });
  const [attachment, setAttachment] = useState(null);
  const [coordinates, setCoordinates] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [localError, setLocalError] = useState('');

  const availableDepartments =
    departments.length > 0 ? departments : DEFAULT_DEPARTMENTS;

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (localError) setLocalError('');
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_MIME.includes(file.type)) {
      setLocalError('Only PNG, JPEG, or WEBP supporting images are allowed.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setLocalError('Supporting image must be under 350 KB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({
        name: file.name,
        mimeType: file.type,
        dataUrl: String(reader.result),
      });
      setLocalError('');
    };
    reader.onerror = () => {
      setLocalError('Unable to read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation is not supported by your browser. Enter location text above.');
      return;
    }
    setGpsLoading(true);
    setGpsStatus('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoordinates({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy ?? 0),
        });
        setGpsLoading(false);
        setGpsStatus('GPS coordinates captured.');
      },
      (err) => {
        setGpsLoading(false);
        setCoordinates(null);
        setGpsStatus(
          err.code === 1
            ? 'GPS permission denied — continuing safely with manual location text.'
            : 'Unable to fetch GPS location — continuing safely with manual location text.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const title = form.title.trim();
    const description = form.description.trim();
    const category = form.category.trim();

    if (title.length < 5) {
      setLocalError('Title must be at least 5 characters.');
      return;
    }
    if (description.length < 10) {
      setLocalError('Description must be at least 10 characters.');
      return;
    }
    if (category.length < 2) {
      setLocalError('Category must be at least 2 characters.');
      return;
    }

    const succeeded = await onSubmit({
      title,
      description,
      department: form.department,
      category,
      location: form.location.trim() || 'Unspecified',
      coordinates,
      severity: form.severity,
      attachment,
      reporter: {
        displayName: form.reporterName.trim() || defaultReporterName || 'Anonymous',
        channel: 'Web',
      },
    });

    if (succeeded) {
      setForm({ ...INITIAL_FORM, reporterName: defaultReporterName });
      setAttachment(null);
      setCoordinates(null);
      setGpsStatus('');
      setLocalError('');
    }
  };

  const errorMessage = localError || submitError;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-grievance-title"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-indigo-600">
              Grievance Intake
            </span>
            <h3
              id="submit-grievance-title"
              className="mt-1 text-lg font-bold text-slate-900"
            >
              Submit New Grievance
            </h3>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            aria-label="Close submission modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="grievance-title"
              className="block text-xs font-semibold text-slate-700"
            >
              Complaint Title *
            </label>
            <input
              id="grievance-title"
              type="text"
              required
              minLength={5}
              maxLength={160}
              value={form.title}
              onChange={handleChange('title')}
              placeholder="e.g., Refund delayed after cancelling order #88412"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="grievance-description"
              className="block text-xs font-semibold text-slate-700"
            >
              Detailed Description *
            </label>
            <textarea
              id="grievance-description"
              required
              rows={3}
              minLength={10}
              maxLength={2000}
              value={form.description}
              onChange={handleChange('description')}
              placeholder="Describe what happened, when it occurred, and any reference details..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="grievance-department"
                className="block text-xs font-semibold text-slate-700"
              >
                Department *
              </label>
              <select
                id="grievance-department"
                value={form.department}
                onChange={handleChange('department')}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              >
                {availableDepartments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="grievance-category"
                className="block text-xs font-semibold text-slate-700"
              >
                Category *
              </label>
              <input
                id="grievance-category"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={form.category}
                onChange={handleChange('category')}
                placeholder="e.g., Refund Delay"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="grievance-severity"
                className="block text-xs font-semibold text-slate-700"
              >
                Severity
              </label>
              <select
                id="grievance-severity"
                value={form.severity}
                onChange={handleChange('severity')}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              >
                {SEVERITIES.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="grievance-location"
                className="block text-xs font-semibold text-slate-700"
              >
                Location
              </label>
              <input
                id="grievance-location"
                type="text"
                maxLength={120}
                value={form.location}
                onChange={handleChange('location')}
                placeholder="e.g., Hub B / Web"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="grievance-reporter"
                className="block text-xs font-semibold text-slate-700"
              >
                Reporter Name
              </label>
              <input
                id="grievance-reporter"
                type="text"
                maxLength={80}
                value={form.reporterName}
                onChange={handleChange('reporterName')}
                placeholder="Optional"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Optional GPS Location Capture */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                GPS Coordinates (Optional)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={gpsLoading}
                  onClick={handleCaptureGps}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-60"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {gpsLoading ? 'Locating...' : 'Capture Current GPS'}
                </button>
                {coordinates && (
                  <button
                    type="button"
                    onClick={() => {
                      setCoordinates(null);
                      setGpsStatus('');
                    }}
                    className="text-xs font-medium text-rose-600 hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
            {coordinates && (
              <p className="mt-1.5 text-[11px] font-medium text-emerald-700">
                Captured: {coordinates.lat}, {coordinates.lng} (±
                {coordinates.accuracy ?? 0}m)
              </p>
            )}
            {gpsStatus && !coordinates && (
              <p className="mt-1.5 text-[11px] text-slate-600">{gpsStatus}</p>
            )}
          </div>

          {/* Supporting Image Upload */}
          <div>
            <label
              htmlFor="grievance-image"
              className="block text-xs font-semibold text-slate-700"
            >
              Supporting Image (Optional, PNG/JPG/WEBP up to 350 KB)
            </label>
            {!attachment ? (
              <label
                htmlFor="grievance-image"
                className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs font-medium text-slate-600 hover:border-indigo-400 hover:bg-indigo-50/40"
              >
                <ImagePlus className="h-4 w-4 text-indigo-600" />
                <span>Choose an evidence photo or screenshot</span>
                <input
                  id="grievance-image"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageChange}
                  className="sr-only"
                />
              </label>
            ) : (
              <div className="mt-1 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="flex items-center gap-3">
                  <img
                    src={attachment.dataUrl}
                    alt="Supporting evidence preview"
                    className="h-12 w-12 rounded-lg object-cover ring-1 ring-slate-200"
                  />
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      {attachment.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {attachment.mimeType}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachment(null)}
                  className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                  aria-label="Remove attached image"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {isSubmitting ? 'Submitting...' : 'Submit Grievance'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
