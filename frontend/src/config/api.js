export const API_BASE_URL = (import.meta.env.API_BASE_URL);

export function assetUrl(path) {
  if (/^https?:\/\//i.test(path || '')) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}
