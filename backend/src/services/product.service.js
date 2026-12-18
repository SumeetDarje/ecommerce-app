import { withTransaction } from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { slugify, uniqueSlug } from '../utils/slugify.js';
import * as productModel from '../models/product.model.js';
import * as categoryModel from '../models/category.model.js';
import { uploadImage, deleteImages } from './upload.service.js';
import { MAX_IMAGES } from '../middleware/upload.js';

// ---------- Public ----------

export const listPublic = (filters) => productModel.list(filters);

export const getPublicBySlug = async (slug) => {
  const product = await productModel.findOne({ slug, publicOnly: true });
  if (!product) throw ApiError.notFound('Product not found');
  const images = await productModel.getImages(product.id);
  // public_id is an internal Cloudinary detail, so it is not exposed
  product.images = images.map(({ public_id, ...rest }) => rest);
  return product;
};

export const getRelated = async (slug) => {
  const product = await productModel.findOne({ slug, publicOnly: true });
  if (!product) throw ApiError.notFound('Product not found');
  return productModel.listRelated(product.id, product.category_id);
};

// ---------- Admin ----------

export const listAdmin = (filters) => productModel.list(filters, { admin: true });

export const getAdmin = async (id) => {
  const product = await productModel.findOne({ id });
  if (!product) throw ApiError.notFound('Product not found');
  product.images = await productModel.getImages(id);
  return product;
};

const assertCategory = async (categoryId) => {
  if (!(await categoryModel.findById(categoryId))) {
    throw ApiError.badRequest('Selected category does not exist');
  }
};

export const create = async (data) => {
  await assertCategory(data.category_id);
  const slug = await uniqueSlug(slugify(data.name), productModel.slugExists);
  const { id } = await productModel.create({ ...data, slug });
  return getAdmin(id);
};

// The slug is NOT changed on rename, so shared product links stay valid.
export const update = async (id, data) => {
  await assertCategory(data.category_id);
  if (!(await productModel.update(id, data))) throw ApiError.notFound('Product not found');
  return getAdmin(id);
};

export const remove = async (id) => {
  const images = await productModel.getImages(id);
  const deleted = await productModel.remove(id); // images cascade; order history keeps its snapshot
  if (!deleted) throw ApiError.notFound('Product not found');
  await deleteImages(images.map((i) => i.public_id));
};

export const addImages = async (productId, files) => {
  if (!(await productModel.findOne({ id: productId }))) {
    throw ApiError.notFound('Product not found');
  }
  const existing = await productModel.countImages(productId);
  if (existing + files.length > MAX_IMAGES) {
    throw ApiError.badRequest(`A product can have at most ${MAX_IMAGES} images`);
  }

  // Upload everything first. If any upload fails, remove the ones that worked.
  const settled = await Promise.allSettled(files.map((f) => uploadImage(f.buffer)));
  const uploaded = settled.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  const failed = settled.find((r) => r.status === 'rejected');
  if (failed) {
    await deleteImages(uploaded.map((u) => u.publicId));
    throw failed.reason;
  }

  try {
    await withTransaction(async (client) => {
      let sortOrder = await productModel.nextSortOrder(productId, client);
      const hadImages = (await productModel.countImages(productId, client)) > 0;
      for (const [index, img] of uploaded.entries()) {
        await productModel.addImage(
          {
            productId,
            url: img.url,
            publicId: img.publicId,
            altText: null,
            sortOrder: sortOrder++,
            isPrimary: !hadImages && index === 0, // first image ever becomes primary
          },
          client
        );
      }
    });
  } catch (err) {
    await deleteImages(uploaded.map((u) => u.publicId)); // no orphaned files
    throw err;
  }

  return productModel.getImages(productId);
};

export const removeImage = async (productId, imageId) => {
  const image = await withTransaction(async (client) => {
    const found = await productModel.findImage(productId, imageId, client);
    if (!found) throw ApiError.notFound('Image not found');
    await productModel.deleteImage(imageId, client);
    if (found.is_primary) await productModel.promoteFirstImage(productId, client);
    return found;
  });
  await deleteImages([image.public_id]);
  return productModel.getImages(productId);
};

export const setPrimaryImage = async (productId, imageId) => {
  await withTransaction(async (client) => {
    if (!(await productModel.findImage(productId, imageId, client))) {
      throw ApiError.notFound('Image not found');
    }
    await productModel.clearPrimary(productId, client);
    await productModel.markPrimary(imageId, client);
  });
  return productModel.getImages(productId);
};