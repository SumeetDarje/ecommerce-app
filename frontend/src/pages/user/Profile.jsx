import useAuth from '../../hooks/useAuth.js';

// Minimal for now. Editing profile + addresses comes in a later stage.
export default function Profile() {
  const { user } = useAuth();

  const rows = [
    ['Name', user.name],
    ['Email', user.email],
    ['Phone', user.phone || 'Not provided'],
    ['Role', user.role],
    ['Member since', new Date(user.created_at).toLocaleDateString('en-IN', { dateStyle: 'long' })],
  ];

  return (
    <div className="container-page py-10">
      <h1 className="text-2xl font-bold text-slate-900">My profile</h1>
      <dl className="mt-6 max-w-xl divide-y divide-slate-200 rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 px-5 py-3.5 text-sm">
            <dt className="text-slate-500">{label}</dt>
            <dd className="font-medium capitalize text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}