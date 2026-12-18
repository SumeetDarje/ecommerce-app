import ApiError from '../utils/ApiError.js';
import { slugify, uniqueSlug } from '../utils/slugify.js';
import * as categoryModel from '../models/category.model.js';

// Two levels only (category -> subcategory). This also rules out cycles.
const assertValidParent = async (parentId, selfId = null) => {
  if (parentId == null) return;
  if (parentId === selfId) throw ApiError.badRequest('A category cannot be its own parent');
  const parent = await categoryModel.findById(parentId);
  if (!parent) throw ApiError.badRequest('Parent category does not exist');
  if (parent.parent_id !== null) throw ApiError.badRequest('Only two category levels are supported');
  if (selfId && (await categoryModel.countChildren(selfId)) > 0) {
    throw ApiError.badRequest('This category has subcategories, so it cannot become a subcategory');
  }
};

export const listPublic = () => categoryModel.listPublic();
export const listAll = () => categoryModel.listAll();

export const create = async (data) => {
  await assertValidParent(data.parent_id);
  const slug = await uniqueSlug(slugify(data.name), categoryModel.slugExists);
  const { id } = await categoryModel.create({ ...data, slug });
  return categoryModel.findById(id);
};

// The slug is NOT changed on rename, so existing links keep working.
export const update = async (id, data) => {
  if (!(await categoryModel.findById(id))) throw ApiError.notFound('Category not found');
  await assertValidParent(data.parent_id, id);
  await categoryModel.update(id, data);
  return categoryModel.findById(id);
};

export const remove = async (id) => {
  if (!(await categoryModel.findById(id))) throw ApiError.notFound('Category not found');
  const used = await categoryModel.countProducts(id);
  if (used > 0) {
    throw ApiError.conflict(
      `Cannot delete: ${used} product(s) use this category. Move or delete them first.`
    );
  }
  await categoryModel.remove(id); // the FK (ON DELETE RESTRICT) is the final safety net
};