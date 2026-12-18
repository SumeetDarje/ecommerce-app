// "Wireless Headphones (Pro)" -> "wireless-headphones-pro"
export const slugify = (text) =>
  text
    .toString()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // strip accents
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100) || 'item';

// Appends -2, -3, ... until `exists(slug)` returns false.
export const uniqueSlug = async (base, exists) => {
  let slug = base;
  let n = 1;
  while (await exists(slug)) {
    n += 1;
    slug = `${base}-${n}`;
  }
  return slug;
};