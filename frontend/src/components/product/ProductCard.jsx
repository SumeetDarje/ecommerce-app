import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ImageOff } from 'lucide-react';
import { discountPercent, formatPrice } from '../../utils/format.js';

export default function ProductCard({ product }) {
  const { name, slug, price, sale_price, effective_price, image_url, stock, category_name } =
    product;
  const off = discountPercent(price, sale_price);

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="group overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 hover:shadow-md"
    >
      <Link to={`/product/${slug}`} className="block">
        <div className="relative aspect-square overflow-hidden bg-slate-100">
          {image_url ? (
            <img
              src={image_url}
              alt={name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-slate-400">
              <ImageOff className="h-8 w-8" aria-hidden="true" />
            </div>
          )}
          {off > 0 && (
            <span className="absolute left-2 top-2 rounded-md bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
              -{off}%
            </span>
          )}
          {stock <= 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm font-semibold text-slate-700">
              Out of stock
            </div>
          )}
        </div>
        <div className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {category_name}
          </p>
          <h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold text-slate-900">
            {name}
          </h3>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="text-base font-bold text-slate-900">
              {formatPrice(effective_price)}
            </span>
            {sale_price != null && (
              <span className="text-sm text-slate-400 line-through">{formatPrice(price)}</span>
            )}
          </p>
        </div>
      </Link>
    </motion.article>
  );
}