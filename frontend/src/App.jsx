import { useEffect, useState } from 'react';
import axios from 'axios';

export default function App() {
  const [status, setStatus] = useState('Checking API...');

  useEffect(() => {
    axios
      .get('/api/health')
      .then((res) => setStatus(res.data.message))
      .catch(() => setStatus('API not reachable'));
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 text-white gap-3">
      <h1 className="text-4xl font-bold">E-Commerce App</h1>
      <p className="text-emerald-400">Backend status: {status}</p>
    </div>
  );
}