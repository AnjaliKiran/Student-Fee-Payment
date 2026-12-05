export async function api(path, options = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch {
    throw new Error('Could not reach the portal. Check your connection and try again.');
  }
  if (response.status === 204) return null;
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(result?.detail || result?.message || 'The request could not be completed.');
    error.status = response.status;
    throw error;
  }
  return result;
}

export function post(path, session, body) {
  const headers = { [session.csrfHeader]: session.csrfToken };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return api(path, { method: 'POST', headers, body: JSON.stringify(body) });
}
