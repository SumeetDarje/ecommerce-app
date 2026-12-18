// The access token lives ONLY in this variable (JavaScript memory).
// Not localStorage, not sessionStorage, not a cookie: injected scripts (XSS)
// can't find it in storage, and a page refresh wipes it. The refresh-token
// cookie then gets us a new one (see AuthProvider).
let accessToken = null;

export const getAccessToken = () => accessToken;
export const setAccessToken = (token) => {
  accessToken = token;
};
export const clearAccessToken = () => {
  accessToken = null;
};