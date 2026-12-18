import { v2 as cloudinary } from 'cloudinary';
import { config } from '../config/env.js';
import ApiError from '../utils/ApiError.js';

if (config.cloudinary.enabled) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
    secure: true,
  });
}

export const uploadImage = (buffer, folder = 'ecommerce/products') => {
  if (!config.cloudinary.enabled) {
    throw new ApiError(503, 'Image uploads are not configured on the server');
  }
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        // Downscale huge photos, never enlarge small ones
        transformation: [{ width: 1600, height: 1600, crop: 'limit' }],
      },
      (error, result) =>
        error ? reject(error) : resolve({ url: result.secure_url, publicId: result.public_id })
    );
    stream.end(buffer);
  }).catch((err) => {
    console.error('Cloudinary upload failed:', err.message);
    throw new ApiError(502, 'Image upload failed. Please try again.');
  });
};

// Best effort: a failed cleanup must never fail the request.
export const deleteImages = async (publicIds) => {
  const ids = publicIds.filter(Boolean);
  if (!ids.length || !config.cloudinary.enabled) return;
  const results = await Promise.allSettled(ids.map((id) => cloudinary.uploader.destroy(id)));
  results.forEach((r) => {
    if (r.status === 'rejected') console.error('Cloudinary delete failed:', r.reason?.message);
  });
};