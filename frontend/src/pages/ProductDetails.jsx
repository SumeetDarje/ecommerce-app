import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, ImageOff } from 'lucide-react';
import { fetchProduct, fetchRelated } from '../services/catalog.service.js';
import { discountPercent, formatPrice } from '../utils/format.js';
import PageLoader from '../components/common/PageLoader.jsx';
import ProductCard from '../components/product/ProductCard.jsx';
import NotFound from './NotFound.jsx';

const stockLabel = (stock) => {
  if (stock <= 0) return { text: 'Out of stock', cls: 'text-red-600' };
  if (stock <= 10) return { text: `Only ${stock} left`, cls: 'text-amber-600' };
  return { text: 'In stock', cls: 'text-emerald-600' };
};

export default function ProductDetails() {
  const { slug } = useParams();
  const [state, setState] = useState({ loading: true, product: null, notFound: false });
  const [related, setRelated] = useState([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let current = true;
    setState({ loading: true, product: null, notFound: false });
    setActive(0);
    window.scrollTo({ top: 0 });

    fetchProduct(slug)
      .then((product) => current && setState({ loading: false, product, notFound: false }))
      .catch(() => current && setState({ loading: false, product: null, notFound: true }));
    fetchRelated(slug)
      .then((items) => current && setRelated(items))
      .catch(() => current && setRelated([]));

    return () => {
      current = false;
    };
  }, [slug]);

  if (state.loading) return <PageLoader />;
  if (state.notFound || !state.product) return <NotFound />;

  const p = state.product;
  const off = discountPercent(p.price, p.sale_price);
  const stock = stockLabel(p.stock);
  const specs = Object.entries(p.specifications ?? {});

  return (
    <div className="container-page py-8">
      <nav className="flex items-center gap-1 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link to="/shop" className="hover:text-slate-900">Shop</Link>
        <ChevronRight className="h-4 w-4" />
        <Link to={`/shop?category=${p.category_slug}`} className="hover:text-slate-900">
          {p.category_name}
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="truncate text-slate-900">{p.name}</span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div>
          <div className="aspect-square overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200">
            {p.images[active] ? (
              <img src={p.images[active].image_url} alt={p.images[active].alt_text || p.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-slate-400">
                <ImageOff className="h-12 w-12" />
              </div>
            )}
          </div>
          {p.images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {p.images.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => setActive(i)}
                  aria-label={`Show image ${i + 1}`}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg ring-2 ${i === active ? 'ring-brand-600' : 'ring-transparent hover:ring-slate-300'}`}
                >
                  <img src={img.image_url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-brand-600">{p.category_name}</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">{p.name}</h1>
          {p.short_description && <p className="mt-2 text-slate-600">{p.short_description}</p>}

          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold text-slate-900">{formatPrice(p.effective_price)}</span>
            {p.sale_price != null && (
              <>
                <span className="text-lg text-slate-400 line-through">{formatPrice(p.price)}</span>
                <span className="rounded-md bg-red-100 px-2 py-0.5 text-sm font-bold text-red-700">{off}% off</span>
              </>
            )}
          </div>
          <p className={`mt-3 text-sm font-semibold ${stock.cls}`}>{stock.text}</p>

          {/* Stage 8 adds quantity selector + Add to cart here */}

          {p.description && (
            <div className="mt-8">
              <h2 className="text-lg font-semibold text-slate-900">Description</h2>
              <p className="mt-2 whitespace-pre-line text-slate-600">{p.description}</p>
            </div>
          )}

          {specs.length > 0 && (
            <div className="mt-8">
              <h2 className="text-lg font-semibold text-slate-900">Specifications</h2>
              <dl className="mt-2 divide-y divide-slate-200 rounded-xl bg-white ring-1 ring-slate-200">
                {specs.map(([key, value]) => (
                  <div key={key} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
                    <dt className="text-slate-500">{key}</dt>
                    <dd className="text-right font-medium text-slate-900">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-xl font-bold text-slate-900">You may also like</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((r) => <ProductCard key={r.id} product={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}