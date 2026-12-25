export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PLANT_FALLBACK_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" fill="none">
      <rect width="400" height="400" fill="#eef4f0"/>
      <circle cx="200" cy="200" r="96" fill="#124c36" fill-opacity="0.08"/>
      <path d="M200 280V170M200 215C200 180 230 145 275 140C270 185 240 215 200 215ZM200 235C200 205 172 178 135 172C140 210 165 235 200 235Z" stroke="#124c36" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`
  );

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const apiFetch = async (url, options = {}) => {
  const user = getStoredUser();
  const headers = {
    ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  if (user?.token && !headers.Authorization) {
    headers.Authorization = `Bearer ${user.token}`;
  }

  const res = await fetch(url, { ...options, headers });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = data?.message || data?.error || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
};
