export const getToken = () => localStorage.getItem('m4b_token');
export const setToken = (t) => (t ? localStorage.setItem('m4b_token', t) : localStorage.removeItem('m4b_token'));
export const getTheme = () => localStorage.getItem('m4b_theme') || 'colorful';
export const setTheme = (t) => { localStorage.setItem('m4b_theme', t); document.documentElement.dataset.theme = t; };

export async function api(path, opts = {}) {
  const res = await fetch('/api' + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(getToken() ? { Authorization: 'Bearer ' + getToken() } : {}), ...(opts.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'HTTP ' + res.status);
  return data;
}
