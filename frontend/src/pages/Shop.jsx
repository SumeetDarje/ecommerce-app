import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Search, SlidersHorizontal, PackageSearch } from 'lucide-react';
import useDebounce from '../hooks/useDebounce.js';
import { fetchCategories, fetchProducts } from '../services/catalog.service.js';
import { getErrorMessage } from '../utils/errors.js';
import ProductCard from '../components/product/ProductCard.jsx';
import ProductCardSkeleton from '../components/product/ProductCardSkeleton.jsx';
import Pagination from '../components/common/Pagination.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Button from '../components/common/Button.jsx';

const SORTS = [
  ['newest', 'Newest'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['name_asc', 'Name: A to Z'],
];

// The URL is the single source of truth for filters, so the page can be
// refreshed, bookmarked and shared (e.g. /shop?category=fashion&sort=price_asc).
export default function Shop() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const category = params.get('category') ?? '';
  const sort = params.get('sort') ?? 'newest';
  const inStock = params.get('inStock') === 'true';
  const page = Number(params.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(search);
  const [minPrice, setMinPrice] = useState(params.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState(params.get('maxPrice') ?? '');
  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({ products: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const debouncedSearch = useDebounce(searchInput, 400);

  // Change URL params. Any change except "page" resets to page 1.
  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === '' || value == null || value === false) next.delete(key);
      else next.set(key, String(value));
    });
    if (!('page' in changes)) next.delete('page');
    setParams(next, { replace: true });
  };

  useEffect(() => {
    fetchCategories().then(setCategories).catch(() => {});
  }, []);

  // Typing -> (400 ms pause) -> URL update
  useEffect(() => {
    if (debouncedSearch.trim() !== search) update({ search: debouncedSearch.trim() });
  }, [debouncedSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  // URL changes -> fetch. The AbortController cancels an outdated request when
  // a newer one starts, so a slow old response can never overwrite a newer one.
  const queryString = params.toString();
  useEffect(() => {
    const controller = new AbortController();
    const query = Object.fromEntries(new URLSearchParams(queryString));
    setLoading(true);
    setError('');
    fetchProducts({ ...query, limit: 12 }, controller.signal)
      .then(setData)
      .catch((err) => {
        if (axios.isCancel(err)) return;
        setError(getErrorMessage(err, 'Could not load products'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [queryString, reloadKey]);

  const clearFilters = () => {
    setSearchInput('');
    setMinPrice('');
    setMaxPrice('');
    setParams({}, { replace: true });
  };

  const hasFilters = Boolean(search || category || inStock || minPrice || maxPrice);

  const filters = (
    <div className="space-y-6">
      <div>
        <h2 className="mb-2 text-sm font-semibold text-slate-900">Category</h2>
        <ul className="space-y-1 text-sm">
          <li>
            <button
              onClick={() => update({ category: '' })}
              className={`w-full rounded-lg px-3 py-1.5 text-left ${!category ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              All products
            </button>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <button
                onClick={() => update({ category: c.slug })}
                className={`flex w-full justify-between rounded-lg px-3 py-1.5 text-left ${category === c.slug ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                <span>{c.parent_id ? `- ${c.name}` : c.name}</span>
                <span className="text-slate-400">{c.product_count}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold text-slate-900">Price (Rs.)</h2>
        <div className="flex items-center gap-2">
          <input type="number" min="0" placeholder="Min" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <span className="text-slate-400">-</span>
          <input type="number" min="0" placeholder="Max" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <Button size="sm" variant="secondary" className="mt-2 w-full" onClick={() => update({ minPrice, maxPrice })}>
          Apply
        </Button>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={inStock} onChange={(e) => update({ inStock: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
        In stock only
      </label>

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={clearFilters} className="w-full">
          Clear all filters
        </Button>
      )}
    </div>
  );

  return (
    <div className="container-page py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-slate-900">
          {search ? `Results for "${search}"` : 'Shop'}
        </h1>
        <div className="flex gap-2">
          <div className="relative flex-1 sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search products"
              aria-label="Search products"
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => update({ sort: e.target.value })}
            aria-label="Sort products"
            className="rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            {SORTS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <Button variant="secondary" className="lg:hidden" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen}>
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[16rem_1fr]">
        <aside className={`${filtersOpen ? 'block' : 'hidden'} rounded-xl bg-white p-4 ring-1 ring-slate-200 lg:block lg:self-start`}>
          {filters}
        </aside>

        <section aria-live="polite">
          {error ? (
            <EmptyState
              title="Something went wrong"
              text={error}
              action={<Button onClick={() => setReloadKey((k) => k + 1)}>Try again</Button>}
            />
          ) : loading ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => <ProductCardSkeleton key={i} />)}
            </div>
          ) : data.products.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              title="No products found"
              text="Try a different search or remove some filters."
              action={hasFilters && <Button onClick={clearFilters}>Clear filters</Button>}
            />
          ) : (
            <>
              <p className="mb-4 text-sm text-slate-500">{data.meta.total} product(s)</p>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {data.products.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
              <Pagination
                page={data.meta.page}
                totalPages={data.meta.totalPages}
                onChange={(p) => {
                  update({ page: p });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}