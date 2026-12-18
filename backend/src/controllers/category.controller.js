import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { parseId } from '../utils/parseId.js';
import * as categoryService from '../services/category.service.js';

export const listPublic = asyncHandler(async (req, res) => {
  sendSuccess(res, await categoryService.listPublic(), 'Categories');
});

export const listAdmin = asyncHandler(async (req, res) => {
  sendSuccess(res, await categoryService.listAll(), 'Categories');
});

export const create = asyncHandler(async (req, res) => {
  sendSuccess(res, await categoryService.create(req.body), 'Category created', 201);
});

export const update = asyncHandler(async (req, res) => {
  const category = await categoryService.update(parseId(req.params.id), req.body);
  sendSuccess(res, category, 'Category updated');
});

export const remove = asyncHandler(async (req, res) => {
  await categoryService.remove(parseId(req.params.id));
  sendSuccess(res, null, 'Category deleted');
});