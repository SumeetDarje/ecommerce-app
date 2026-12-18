import { Link, Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Store } from 'lucide-react';

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-brand-50 via-white to-slate-100 px-4 py-10">
      <Link to="/" className="mb-6 flex items-center gap-2 text-2xl font-extrabold text-slate-900">
        <Store className="h-7 w-7 text-brand-600" aria-hidden="true" />
        ShopEase
      </Link>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200 sm:p-8"
      >
        <Outlet />
      </motion.div>
    </div>
  );
}