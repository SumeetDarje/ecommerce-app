import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Tags } from 'lucide-react';
import {
  adminFetchCategories,
  adminCreateCategory,
  adminUpdateCategory,
  adminDeleteCategory,
} from '../../services/catalog.service.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import Modal from '../../components/common/Modal.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import PageLoader from '../../components/common/PageLoader.jsx';
import Input from '../../components/common/Input.jsx';
import Button from '../../components/common/Button.jsx';
import { Select, Textarea, Checkbox } from '../../components/common/FormFields.jsx';

const EMPTY = { name: '', description: '', parent_id: '', is_active: true };

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, {id,...} = edit
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setCategories(await adminFetchCategories());
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const openModal = (category = null) => {
    setErrors({});
    setForm(
      category
        ? { name: category.name, description: category.description ?? '', parent_id: category.parent_id ? String(category.parent_id) : '', is_active: category.is_active }
        : EMPTY
    );
    setEditing(category ?? {});
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return setErrors({ name: 'Name must be at least 2 characters' });

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      parent_id: form.parent_id ? Number(form.parent_id) : null,
      is_active: form.is_active,
    };
    setSaving(true);
    try {
      if (editing.id) await adminUpdateCategory(editing.id, payload);
      else await adminCreateCategory(payload);
      toast.success(editing.id ? 'Category updated' : 'Category created');
      setEditing(null);
      load();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await adminDeleteCategory(toDelete.id);
      toast.success('Category deleted');
      setToDelete(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err)); // e.g. "Cannot delete: 3 product(s) use this category..."
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  // Only top-level categories can be parents (two levels max)
  const parentOptions = categories.filter((c) => !c.parent_id && c.id !== editing?.id);

  if (loading) return <PageLoader />;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Categories</h1>
        <Button onClick={() => openModal()}><Plus className="h-4 w-4" /> Add category</Button>
      </div>

      <div className="mt-5">
        {categories.length === 0 ? (
          <EmptyState icon={Tags} title="No categories yet" />
        ) : (
          <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Parent</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{c.name}<span className="ml-2 text-xs font-normal text-slate-400">/{c.slug}</span></td>
                    <td className="px-4 py-3 text-slate-600">{c.parent_name ?? '-'}</td>
                    <td className="px-4 py-3 text-slate-600">{c.product_count}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${c.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{c.is_active ? 'Active' : 'Hidden'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openModal(c)} aria-label={`Edit ${c.name}`} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button>
                        <button onClick={() => setToDelete(c)} aria-label={`Delete ${c.name}`} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={Boolean(editing)} title={editing?.id ? 'Edit category' : 'Add category'} onClose={() => setEditing(null)}>
        <form onSubmit={handleSave} noValidate className="space-y-4">
          <Input label="Name" name="name" value={form.name} onChange={handleChange} error={errors.name} autoFocus />
          <Textarea label="Description (optional)" name="description" rows={3} value={form.description} onChange={handleChange} error={errors.description} />
          <Select label="Parent category (optional)" name="parent_id" value={form.parent_id} onChange={handleChange} error={errors.parent_id}>
            <option value="">None (top level)</option>
            {parentOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Checkbox label="Visible in store" name="is_active" checked={form.is_active} onChange={handleChange} />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete category?"
        message={`Delete "${toDelete?.name}"? This only works if no products use it.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}