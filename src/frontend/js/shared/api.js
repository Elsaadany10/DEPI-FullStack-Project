import { API_BASE_URL, MOCKED_PREFIXES, TOKEN_KEY, USER_KEY } from './config.js';

export class ApiError extends Error {
  constructor(status, message, errors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

function getBasePrefix() {
  return window.location.pathname.includes('/admin/') ? '../' : './';
}

function buildUrl(path, query) {
  const cleanPath = String(path).replace(/^\/+/, '');
  const url = new URL(`${API_BASE_URL}/${cleanPath}`);

  if (query && typeof query === 'object') {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return { cleanPath, url: url.toString() };
}

function getMockFile(cleanPath) {
  const matched = MOCKED_PREFIXES.some((prefix) => cleanPath.startsWith(prefix.replace(/^\/+/, '')));
  if (!matched) {
    return null;
  }

  const slug = cleanPath.split('?')[0].replace(/\//g, '-');
  return `${getBasePrefix()}mocks/${slug}.json`;
}

async function request(method, path, { query = null, body = null } = {}) {
  const { cleanPath, url } = buildUrl(path, query);

  if (method === 'GET') {
    const mockUrl = getMockFile(cleanPath);
    if (mockUrl) {
      const mockResponse = await fetch(mockUrl);
      if (mockResponse.ok) {
        return await mockResponse.json();
      }
    }
  }

  const headers = {
    Accept: 'application/json'
  };

  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const options = { method, headers };
  if (body !== null && body !== undefined) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check that the API is running.', null);
  }

  if (response.status === 204) {
    return null;
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const message = payload?.message || `Request failed (${response.status}).`;
    const errors = payload?.errors || null;

    if (response.status === 401 && !cleanPath.startsWith('auth/login') && !cleanPath.startsWith('auth/register')) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      const returnUrl = encodeURIComponent(window.location.href);
      window.location.href = `${getBasePrefix()}login.html?returnUrl=${returnUrl}`;
    }

    throw new ApiError(response.status, message, errors);
  }

  return payload;
}

export const api = {
  get(path, query = null) {
    return request('GET', path, { query });
  },
  post(path, body = null) {
    return request('POST', path, { body });
  },
  put(path, body = null) {
    return request('PUT', path, { body });
  },
  delete(path) {
    return request('DELETE', path);
  }
};
