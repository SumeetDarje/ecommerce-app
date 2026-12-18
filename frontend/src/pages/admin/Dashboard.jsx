import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import { getErrorMessage } from '../../utils/errors.js';

// Placeholder. It calls the admin-only backend route from Stage 5 to prove the
// full chain: React -> token interceptor -> requireAdmin middleware.
export default function AdminDashboard() {
  const [result, setResult] = useState({ loading: true, message: '', error: '' });

  useEffect(() => {
    api
      .get('/admin/ping')
      .then((res) => setResult({ loading: false, message: res.data.message, error: '' }))
      .catch((err) => setResult({ loading: false, message: '', error: getErrorMessage(err) }));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Admin dashboard</h1>
      <p className="mt-1 text-slate-600">Analytics arrive in Stage 12.</p>

      <div className="mt-6 max-w-md rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <p className="text-sm text-slate-500">Backend admin check</p>
        {result.loading && <p className="mt-1 font-medium text-slate-700">Checking...</p>}
        {result.message && <p className="mt-1 font-semibold text-emerald-600">{result.message}</p>}
        {result.error && <p className="mt-1 font-semibold text-red-600">{result.error}</p>}
      </div>
    </div>
  );
}