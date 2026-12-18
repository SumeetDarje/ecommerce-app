const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatPrice = (value) => inr.format(Number(value) || 0);

export const discountPercent = (price, salePrice) =>
  salePrice != null && price > 0 ? Math.round((1 - salePrice / price) * 100) : 0;