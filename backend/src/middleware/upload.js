import multer from 'multer';
import ApiError from '../utils/ApiError.js';

export const MAX_IMAGES = 8;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

// memoryStorage: files stay in RAM as Buffers and go straight to Cloudinary.
// Nothing is written to the server disk (Render's disk is wiped on deploy).
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: MAX_IMAGES },
  fileFilter: (req, file, cb) =>
    ALLOWED_TYPES.has(file.mimetype)
      ? cb(null, true)
      : cb(ApiError.badRequest('Only JPEG, PNG or WebP images are allowed')),
});

// The browser-supplied mimetype can be faked, so we also check the file's
// first bytes ("magic numbers").
const hasImageSignature = (buf) => {
  if (buf.length < 12) return false;
  const jpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const png = buf
    .subarray(0, 8)
    .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp =
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP';
  return jpeg || png || webp;
};

// Use as route middleware: field name must be "images".
export const uploadImages = [
  upload.array('images', MAX_IMAGES),
  (req, res, next) => {
    const files = req.files ?? [];
    if (!files.length) return next(ApiError.badRequest('Select at least one image'));
    if (!files.every((f) => hasImageSignature(f.buffer))) {
      return next(ApiError.badRequest('One of the files is not a valid image'));
    }
    next();
  },
];