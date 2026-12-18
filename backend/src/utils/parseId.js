import ApiError from './ApiError.js';

// Route params are strings from the URL, so never trust them as numbers.
export const parseId = (value, name = 'id') => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 2147483647) {
    throw ApiError.badRequest(`Invalid ${name}`);
  }
  return n;
};