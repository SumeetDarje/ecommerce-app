// Turns any Axios error into a message that's safe to show the user.
export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response) return error.response.data?.message || fallback;
  if (error?.request) {
    return 'Cannot reach the server. Please check your connection and try again.';
  }
  return fallback;
};

// Backend validation errors arrive as: errors: [{ field, message }, ...]
// This converts them to { field: message } (first message per field).
export const getFieldErrors = (error) => {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, item) => {
    if (item.field && !acc[item.field]) acc[item.field] = item.message;
    return acc;
  }, {});
};