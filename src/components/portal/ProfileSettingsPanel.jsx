import { useState } from 'react';
import { User, Save } from 'lucide-react';

export default function ProfileSettingsPanel({
  profile,
  isLiveAuth,
  onSaveProfile,
}) {
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    profile?.notificationsEnabled ?? true
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!onSaveProfile) return;
    setSaving(true);
    setFeedback('');
    try {
      await onSaveProfile({
        displayName: displayName.trim(),
        notificationsEnabled,
      });
      setFeedback('Profile settings saved.');
    } catch (err) {
      setFeedback(err?.message || 'Unable to update profile settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <User className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Account &amp; Profile Settings
          </h2>
          <p className="text-xs text-slate-500">
            Role: <strong className="uppercase">{profile?.role ?? 'preview'}</strong>{' '}
            {profile?.email ? `• ${profile.email}` : ''}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {feedback && (
          <p className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700">
            {feedback}
          </p>
        )}

        <div>
          <label
            htmlFor="profile-name"
            className="block text-xs font-semibold text-slate-700"
          >
            Display Name
          </label>
          <input
            id="profile-name"
            type="text"
            required
            minLength={2}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={notificationsEnabled}
            onChange={(e) => setNotificationsEnabled(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
          />
          Receive in-app status update notifications
        </label>

        <button
          type="submit"
          disabled={saving || !isLiveAuth}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>

        {!isLiveAuth && (
          <p className="text-xs text-slate-500">
            Sign in with Firebase Authentication to save profile changes.
          </p>
        )}
      </form>
    </section>
  );
}
