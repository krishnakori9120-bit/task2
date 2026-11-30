import { useState } from 'react';
import { Building2, Plus, Users } from 'lucide-react';

export default function DepartmentsPanel({
  departments,
  users = [],
  isLiveApi,
  isFullAdmin = false,
  onCreateDepartment,
  onUpdateUserRole,
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [leadOfficer, setLeadOfficer] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [userMsg, setUserMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!onCreateDepartment) return;
    setSaving(true);
    setError('');
    try {
      await onCreateDepartment({
        name: name.trim(),
        description: description.trim(),
        leadOfficer: leadOfficer.trim() || 'Unassigned',
      });
      setName('');
      setDescription('');
      setLeadOfficer('');
    } catch (err) {
      setError(err?.message || 'Unable to create department.');
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (uid, role, department) => {
    if (!onUpdateUserRole) return;
    setUserMsg('');
    try {
      await onUpdateUserRole(uid, role, department);
      setUserMsg('User role updated.');
    } catch (err) {
      setUserMsg(err?.message || 'Unable to update user role.');
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Department Directory
            </h2>
            <p className="text-xs text-slate-500">
              Departments receiving and resolving grievances
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
            <Building2 className="h-3.5 w-3.5 text-indigo-600" />
            {departments.length} departments
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {departments.map((dept) => (
            <div
              key={dept.id ?? dept.name}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <p className="text-sm font-semibold text-slate-900">{dept.name}</p>
              <p className="mt-1 text-xs text-slate-600">{dept.description}</p>
              <p className="mt-2 text-xs text-slate-500">
                Lead Officer:{' '}
                <strong className="text-slate-700">
                  {dept.leadOfficer ?? 'Unassigned'}
                </strong>
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <h3 className="text-sm font-semibold text-slate-900">
          Add Department (Admin Only)
        </h3>
        {!isLiveApi && (
          <p className="mt-1 text-xs text-slate-500">
            Connect Firebase Firestore to persist new departments.
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-3 space-y-3">
          {error && (
            <p className="rounded-xl bg-rose-50 p-2.5 text-xs text-rose-700">
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Department Name (e.g., Infrastructure)"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={leadOfficer}
              onChange={(e) => setLeadOfficer(e.target.value)}
              placeholder="Lead Officer Name"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
          <input
            type="text"
            required
            minLength={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description of responsibilities..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={saving || !isLiveApi}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" />
            {saving ? 'Adding...' : 'Create Department'}
          </button>
        </form>
      </section>

      {/* Officer & Role Management */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Officer &amp; Role Management
            </h3>
          </div>
          <span className="text-xs text-slate-500">{users.length} users</span>
        </div>

        {userMsg && (
          <p className="mb-3 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-800">
            {userMsg}
          </p>
        )}

        {!isLiveApi || !isFullAdmin ? (
          <p className="text-xs text-slate-500">
            Sign in as an Administrator with live Firestore connected to assign
            officer roles and departments.
          </p>
        ) : users.length === 0 ? (
          <p className="text-xs text-slate-500">No registered users found.</p>
        ) : (
          <div className="space-y-2.5">
            {users.map((u) => (
              <div
                key={u.uid}
                className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    {u.displayName || 'User'}{' '}
                    <span className="font-normal text-slate-500">
                      ({u.email})
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Current: {u.role} • {u.department || 'Unassigned'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Role for ${u.email}`}
                    value={u.role}
                    onChange={(e) =>
                      handleRoleChange(u.uid, e.target.value, u.department)
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
                  >
                    <option value="citizen">citizen</option>
                    <option value="officer">officer</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
