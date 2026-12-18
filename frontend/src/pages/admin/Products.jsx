import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Search, Package } from 'lucide-react';
import { adminFetchProducts, adminDeleteProduct } from '../../services/catalog.service.js';
import { getErrorMessage } from '../../utils/errors.js';
import { formatPrice } from '../../utils/format.js';
import useDebounce from '../../hooks/useDebounce.js';
import Button from '../../components/common/Button.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import PageLoader from '../../components/common/PageLoader.jsx';

export default function Products() {
  const [data, setData] = useState({ products: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 400);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await adminFetchProducts({ search, page, limit: 10, sort: 'newest' }));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load products'));
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [search]);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await adminDeleteProduct(toDelete.id);
      toast.success('Product deleted');
      setToDelete(null);
      if (data.products.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Products</h1>
        <Link to="/admin/products/new">
          <Button><Plus className="h-4 w-4" /> Add product</Button>
        </Link>
      </div>

      <div className="relative mt-5 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search by name or SKU" aria-label="Search products" className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100" />
      </div>

      <div className="mt-5">
        {loading ? (
          <PageLoader />
        ) : data.products.length === 0 ? (
          <EmptyState icon={Package} title="No products found" text="Add your first product to get started." />
        ) : (
          <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.image_url ? (
                          <img src={p.image_url} alt="" className="h-10 w-10 rounded-md object-cover" />
                        ) : (
                          <div className="h-10 w-10 rounded-md bg-slate-100" />
                        )}
                        <div>
                          <p className="font-medium text-slate-900">{p.name}</p>
                          {p.is_featured && <span className="text-xs font-semibold text-amber-600">Featured</span>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.category_name}</td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-slate-900">{formatPrice(p.effective_price)}</span>
                      {p.sale_price != null && <span className="ml-1 text-xs text-slate-400 line-through">{formatPrice(p.price)}</span>}
                    </td>
                    <td className={`px-4 py-3 font-medium ${p.stock <= 0 ? 'text-red-600' : p.stock <= 10 ? 'text-amber-600' : 'text-slate-700'}`}>{p.stock}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                        {p.is_active ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Link to={`/admin/products/${p.id}/edit`} aria-label={`Edit ${p.name}`} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100">
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <button onClick={() => setToDelete(p)} aria-label={`Delete ${p.name}`} className="rounded-lg p-2 text-red-600 hover:bg-red-50">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={data.meta?.page ?? 1} totalPages={data.meta?.totalPages ?? 1} onChange={setPage} />
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete product?"
        message={`"${toDelete?.name}" and its images will be permanently deleted. Past orders keep their own copy of the product details.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}