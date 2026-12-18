import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, X, Upload } from 'lucide-react';
import {
  adminFetchCategories,
  adminFetchProduct,
  adminCreateProduct,
  adminUpdateProduct,
  uploadProductImages,
} from '../../services/catalog.service.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import Input from '../../components/common/Input.jsx';
import Button from '../../components/common/Button.jsx';
import PageLoader from '../../components/common/PageLoader.jsx';
import { Select, Textarea, Checkbox } from '../../components/common/FormFields.jsx';
import ImageManager, { checkFiles, MAX_IMAGES } from '../../components/admin/ImageManager.jsx';

const EMPTY = {
  name: '', category_id: '', sku: '', short_description: '', description: '',
  price: '', sale_price: '', stock_quantity: '0', is_featured: false, is_active: true,
};

const validate = (f) => {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
  if (!f.category_id) e.category_id = 'Select a category';
  if (f.price === '' || Number(f.price) < 0) e.price = 'Enter a valid price';
  if (f.sale_price !== '') {
    if (Number(f.sale_price) < 0) e.sale_price = 'Enter a valid sale price';
    else if (Number(f.sale_price) >= Number(f.price)) e.sale_price = 'Must be lower than the price';
  }
  if (!Number.isInteger(Number(f.stock_quantity)) || Number(f.stock_quantity) < 0) {
    e.stock_quantity = 'Enter a whole number, 0 or more';
  }
  return e;
};

export default function ProductForm() {
  const { id } = useParams(); // present on /admin/products/:id/edit
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [specs, setSpecs] = useState([{ key: '', value: '' }]);
  const [images, setImages] = useState([]); // edit mode: saved images
  const [files, setFiles] = useState([]); // create mode: files to upload after saving
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const cats = await adminFetchCategories();
        if (!active) return;
        setCategories(cats);
        if (isEdit) {
          const p = await adminFetchProduct(id);
          if (!active) return;
          setForm({
            name: p.name, category_id: String(p.category_id), sku: p.sku ?? '',
            short_description: p.short_description ?? '', description: p.description ?? '',
            price: String(p.price), sale_price: p.sale_price == null ? '' : String(p.sale_price),
            stock_quantity: String(p.stock_quantity), is_featured: p.is_featured, is_active: p.is_active,
          });
          const rows = Object.entries(p.specifications ?? {}).map(([key, value]) => ({ key, value }));
          setSpecs(rows.length ? rows : [{ key: '', value: '' }]);
          setImages(p.images);
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Could not load the form'));
        if (isEdit) navigate('/admin/products', { replace: true });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [id, isEdit, navigate]);

  // Preview URLs for files chosen in create mode (revoked to avoid memory leaks)
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const setSpec = (index, field, value) =>
    setSpecs((rows) => rows.map((r, i) => (i === index ? { ...r, [field]: value } : r)));

  const handlePickFiles = (e) => {
    const picked = [...e.target.files];
    e.target.value = '';
    const problem = checkFiles(picked, files.length);
    if (problem) return toast.error(problem);
    setFiles((current) => [...current, ...picked]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    if (Object.keys(found).length) {
      setErrors(found);
      return toast.error('Please fix the highlighted fields');
    }

    const payload = {
      name: form.name.trim(),
      category_id: Number(form.category_id),
      sku: form.sku.trim(),
      short_description: form.short_description.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      sale_price: form.sale_price === '' ? null : Number(form.sale_price),
      stock_quantity: Number(form.stock_quantity),
      is_featured: form.is_featured,
      is_active: form.is_active,
      specifications: Object.fromEntries(
        specs.filter((s) => s.key.trim()).map((s) => [s.key.trim(), s.value.trim()])
      ),
    };

    setSaving(true);
    try {
      if (isEdit) {
        await adminUpdateProduct(id, payload);
        toast.success('Product updated');
        navigate('/admin/products');
      } else {
        const product = await adminCreateProduct(payload);
        if (files.length) {
          try {
            await uploadProductImages(product.id, files);
          } catch (err) {
            // The product exists; let the admin retry images on the edit page
            toast.error(`Product saved, but images failed: ${getErrorMessage(err)}`);
            return navigate(`/admin/products/${product.id}/edit`);
          }
        }
        toast.success('Product created');
        navigate('/admin/products');
      }
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err, 'Could not save the product'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-3xl space-y-8 pb-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">{isEdit ? 'Edit product' : 'Add product'}</h1>
        <Link to="/admin/products" className="text-sm font-medium text-brand-600 hover:underline">Back to products</Link>
      </div>

      <section className="space-y-4 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-900">Basic information</h2>
        <Input label="Name" name="name" value={form.name} onChange={handleChange} error={errors.name} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Category" name="category_id" value={form.category_id} onChange={handleChange} error={errors.category_id}>
            <option value="">Select a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.parent_name ? `${c.parent_name} / ${c.name}` : c.name}</option>
            ))}
          </Select>
          <Input label="SKU (optional)" name="sku" value={form.sku} onChange={handleChange} error={errors.sku} hint="Must be unique" />
        </div>
        <Input label="Short description" name="short_description" value={form.short_description} onChange={handleChange} error={errors.short_description} hint="Shown on product cards (max 300 characters)" />
        <Textarea label="Full description" name="description" rows={6} value={form.description} onChange={handleChange} error={errors.description} />
      </section>

      <section className="space-y-4 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-900">Pricing and stock</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Price (Rs.)" name="price" type="number" min="0" step="0.01" value={form.price} onChange={handleChange} error={errors.price} />
          <Input label="Sale price (Rs.)" name="sale_price" type="number" min="0" step="0.01" value={form.sale_price} onChange={handleChange} error={errors.sale_price} hint="Leave empty for no discount" />
          <Input label="Stock quantity" name="stock_quantity" type="number" min="0" step="1" value={form.stock_quantity} onChange={handleChange} error={errors.stock_quantity} />
        </div>
        <div className="flex flex-wrap gap-6">
          <Checkbox label="Featured product" name="is_featured" checked={form.is_featured} onChange={handleChange} />
          <Checkbox label="Visible in store" name="is_active" checked={form.is_active} onChange={handleChange} />
        </div>
      </section>

      <section className="space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-900">Specifications</h2>
        {specs.map((row, i) => (
          <div key={i} className="flex gap-2">
            <input aria-label="Specification name" placeholder="e.g. Battery" value={row.key} onChange={(e) => setSpec(i, 'key', e.target.value)} className="w-1/3 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input aria-label="Specification value" placeholder="e.g. 30 hours" value={row.value} onChange={(e) => setSpec(i, 'value', e.target.value)} className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <button type="button" onClick={() => setSpecs((r) => (r.length > 1 ? r.filter((_, x) => x !== i) : [{ key: '', value: '' }]))} aria-label="Remove row" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
        <Button type="button" variant="ghost" size="sm" onClick={() => setSpecs((r) => [...r, { key: '', value: '' }])}>
          <Plus className="h-4 w-4" /> Add row
        </Button>
      </section>

      <section className="space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-900">Images</h2>
        {isEdit ? (
          <ImageManager productId={id} images={images} onChange={setImages} />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {previews.map((src, i) => (
                <div key={src} className="relative overflow-hidden rounded-lg ring-1 ring-slate-200">
                  <img src={src} alt="" className="aspect-square w-full object-cover" />
                  {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold text-white">PRIMARY</span>}
                  <button type="button" onClick={() => setFiles((f) => f.filter((_, x) => x !== i))} aria-label="Remove image" className="absolute right-1.5 top-1.5 rounded bg-white/90 p-1 text-red-600">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {files.length < MAX_IMAGES && (
                <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-slate-300 text-sm text-slate-500 hover:border-brand-500 hover:text-brand-600">
                  <Upload className="h-5 w-5" /> Add images
                  <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={handlePickFiles} />
                </label>
              )}
            </div>
            <p className="text-xs text-slate-500">Images upload when you save. The first one becomes the primary image.</p>
          </>
        )}
      </section>

      <div className="flex gap-3">
        <Button type="submit" size="lg" loading={saving}>{isEdit ? 'Save changes' : 'Create product'}</Button>
        <Link to="/admin/products"><Button type="button" size="lg" variant="secondary">Cancel</Button></Link>
      </div>
    </form>
  );
}