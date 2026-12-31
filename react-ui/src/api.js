const API_BASE = (
  process.env.REACT_APP_API_URL || 'http://localhost:4000/api'
).replace(/\/$/, '');

export async function apiRequest(path, options = {}) {
  const { token, ...fetchOptions } = options;
  const headers = { ...(fetchOptions.headers || {}) };
  const hasContentType = Object.keys(headers).some(
    (name) => name.toLowerCase() === 'content-type',
  );

  if (fetchOptions.body && !hasContentType) {
    headers['Content-Type'] = 'application/json';
  }
  const isPublicAuthRequest =
    path === '/auth/login' || path === '/auth/register';
  if (token && !isPublicAuthRequest) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...fetchOptions, headers });
  } catch {
    throw new Error('Unable to reach the bank API. Check that the Node.js server is running.');
  }

  const text = await response.text();
  let result = {};
  if (text) {
    try {
      result = JSON.parse(text);
    } catch {
      throw new Error('The bank API returned an invalid response.');
    }
  }

  if (!response.ok) {
    const error = new Error(result.error || 'The request could not be completed.');
    error.status = response.status;
    throw error;
  }

  return result;
}
