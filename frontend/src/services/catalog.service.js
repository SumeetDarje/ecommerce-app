import api from './api.js';

const unwrap = (res) => res.data.data;
const withMeta = (res) => ({ products: res.data.data, meta: res.data.meta });

// ---------- Public ----------
export const fetchCategories = () => api.get('/categories').then(unwrap);
export const fetchProducts = (params, signal) =>
  api.get('/products', { params, signal }).then(withMeta);
export const fetchProduct = (slug) => api.get(`/products/${slug}`).then(unwrap);
export const fetchRelated = (slug) => api.get(`/products/${slug}/related`).then(unwrap);

// ---------- Admin: categories ----------
export const adminFetchCategories = () => api.get('/admin/categories').then(unwrap);
export const adminCreateCategory = (data) => api.post('/admin/categories', data).then(unwrap);
export const adminUpdateCategory = (id, data) =>
  api.put(`/admin/categories/${id}`, data).then(unwrap);
export const adminDeleteCategory = (id) => api.delete(`/admin/categories/${id}`);

// ---------- Admin: products ----------
export const adminFetchProducts = (params) =>
  api.get('/admin/products', { params }).then(withMeta);
export const adminFetchProduct = (id) => api.get(`/admin/products/${id}`).then(unwrap);
export const adminCreateProduct = (data) => api.post('/admin/products', data).then(unwrap);
export const adminUpdateProduct = (id, data) =>
  api.put(`/admin/products/${id}`, data).then(unwrap);
export const adminDeleteProduct = (id) => api.delete(`/admin/products/${id}`);

// ---------- Admin: images (all return the updated image list) ----------
export const uploadProductImages = (id, files) => {
  const formData = new FormData();
  files.forEach((file) => formData.append('images', file)); // field name must be "images"
  return api.post(`/admin/products/${id}/images`, formData).then(unwrap);
};
export const deleteProductImage = (id, imageId) =>
  api.delete(`/admin/products/${id}/images/${imageId}`).then(unwrap);
export const setPrimaryProductImage = (id, imageId) =>
  api.patch(`/admin/products/${id}/images/${imageId}/primary`).then(unwrap);