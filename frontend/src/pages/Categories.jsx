import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Tag } from 'lucide-react';
import { fetchCategories } from '../services/catalog.service.js';
import { getErrorMessage } from '../utils/errors.js';
import PageLoader from '../components/common/PageLoader.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export default function Categories() {
  const [categories, setCategories] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <div className="container-page py-10"><EmptyState title="Could not load categories" text={error} /></div>;
  if (!categories) return <PageLoader />;

  return (
    <div className="container-page py-10">
      <h1 className="text-2xl font-bold text-slate-900">Shop by category</h1>
      {categories.length === 0 ? (
        <div className="mt-6"><EmptyState icon={Tag} title="No categories yet" /></div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Link
                to={`/shop?category=${c.slug}`}
                className="block rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md hover:ring-brand-500"
              >
                <Tag className="h-6 w-6 text-brand-600" aria-hidden="true" />
                <h2 className="mt-3 text-lg font-semibold text-slate-900">{c.name}</h2>
                {c.description && <p className="mt-1 text-sm text-slate-600">{c.description}</p>}
                <p className="mt-3 text-sm font-medium text-brand-600">{c.product_count} product(s)</p>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}