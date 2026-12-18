import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { parseId } from '../utils/parseId.js';
import * as productService from '../services/product.service.js';

const pageMeta = (total, { page, limit }) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

export const listPublic = asyncHandler(async (req, res) => {
  const { rows, total } = await productService.listPublic(req.validatedQuery);
  sendSuccess(res, rows, 'Products', 200, pageMeta(total, req.validatedQuery));
});

export const getBySlug = asyncHandler(async (req, res) => {
  sendSuccess(res, await productService.getPublicBySlug(req.params.slug), 'Product');
});

export const related = asyncHandler(async (req, res) => {
  sendSuccess(res, await productService.getRelated(req.params.slug), 'Related products');
});

// ---------- Admin ----------

export const listAdmin = asyncHandler(async (req, res) => {
  const { rows, total } = await productService.listAdmin(req.validatedQuery);
  sendSuccess(res, rows, 'Products', 200, pageMeta(total, req.validatedQuery));
});

export const getAdmin = asyncHandler(async (req, res) => {
  sendSuccess(res, await productService.getAdmin(parseId(req.params.id)), 'Product');
});

export const create = asyncHandler(async (req, res) => {
  sendSuccess(res, await productService.create(req.body), 'Product created', 201);
});

export const update = asyncHandler(async (req, res) => {
  const product = await productService.update(parseId(req.params.id), req.body);
  sendSuccess(res, product, 'Product updated');
});

export const remove = asyncHandler(async (req, res) => {
  await productService.remove(parseId(req.params.id));
  sendSuccess(res, null, 'Product deleted');
});

export const addImages = asyncHandler(async (req, res) => {
  const images = await productService.addImages(parseId(req.params.id), req.files);
  sendSuccess(res, images, 'Images uploaded', 201);
});

export const removeImage = asyncHandler(async (req, res) => {
  const images = await productService.removeImage(
    parseId(req.params.id),
    parseId(req.params.imageId, 'image id')
  );
  sendSuccess(res, images, 'Image deleted');
});

export const makePrimary = asyncHandler(async (req, res) => {
  const images = await productService.setPrimaryImage(
    parseId(req.params.id),
    parseId(req.params.imageId, 'image id')
  );
  sendSuccess(res, images, 'Primary image updated');
});