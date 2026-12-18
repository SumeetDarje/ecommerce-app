import { useState } from 'react';
import toast from 'react-hot-toast';
import { Star, Trash2, Upload, Loader2 } from 'lucide-react';
import {
  uploadProductImages,
  deleteProductImage,
  setPrimaryProductImage,
} from '../../services/catalog.service.js';
import { getErrorMessage } from '../../utils/errors.js';

export const MAX_IMAGES = 8;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Shared by the create form and this component
export const checkFiles = (picked, existingCount = 0) => {
  if (existingCount + picked.length > MAX_IMAGES) return `At most ${MAX_IMAGES} images per product`;
  if (picked.some((f) => !TYPES.includes(f.type))) return 'Only JPEG, PNG or WebP images are allowed';
  if (picked.some((f) => f.size > MAX_BYTES)) return 'Each image must be 5 MB or smaller';
  return null;
};

export default function ImageManager({ productId, images, onChange }) {
  const [busy, setBusy] = useState(false);

  const run = async (action, successMessage) => {
    setBusy(true);
    try {
      onChange(await action());
      if (successMessage) toast.success(successMessage);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePick = (e) => {
    const picked = [...e.target.files];
    e.target.value = ''; // allows picking the same file again
    if (!picked.length) return;
    const problem = checkFiles(picked, images.length);
    if (problem) return toast.error(problem);
    run(() => uploadProductImages(productId, picked), 'Images uploaded');
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((img) => (
          <div key={img.id} className="group relative overflow-hidden rounded-lg ring-1 ring-slate-200">
            <img src={img.image_url} alt="" className="aspect-square w-full object-cover" />
            {img.is_primary && (
              <span className="absolute left-1.5 top-1.5 rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                PRIMARY
              </span>
            )}
            <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-black/60 p-1.5">
              {!img.is_primary && (
                <button type="button" disabled={busy} onClick={() => run(() => setPrimaryProductImage(productId, img.id), 'Primary image updated')} aria-label="Make primary" className="rounded bg-white/90 p-1.5 text-slate-700 hover:bg-white">
                  <Star className="h-4 w-4" />
                </button>
              )}
              <button type="button" disabled={busy} onClick={() => run(() => deleteProductImage(productId, img.id), 'Image deleted')} aria-label="Delete image" className="rounded bg-white/90 p-1.5 text-red-600 hover:bg-white">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}

        {images.length < MAX_IMAGES && (
          <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-slate-300 text-sm text-slate-500 hover:border-brand-500 hover:text-brand-600">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
            {busy ? 'Working...' : 'Add images'}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden disabled={busy} onChange={handlePick} />
          </label>
        )}
      </div>
      <p className="mt-2 text-xs text-slate-500">
        JPEG, PNG or WebP, up to 5 MB each, max {MAX_IMAGES}. The primary image is the one shown in listings.
      </p>
    </div>
  );
}