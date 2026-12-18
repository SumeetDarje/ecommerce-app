// Where to send a user right after login/registration:
// back to the page they wanted, otherwise admins -> /admin, customers -> /
export const getPostLoginPath = (user, location) => {
  const from = location.state?.from?.pathname;
  if (from) return from;
  return user.role === 'admin' ? '/admin' : '/';
};