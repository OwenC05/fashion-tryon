export async function readJsonResponse<T = any>(response: Response): Promise<T> {
  const raw = await response.text();
  const hasBody = raw.trim().length > 0;

  if (!hasBody) {
    const statusText = response.statusText || `HTTP ${response.status}`;
    throw new Error(response.ok ? "Response body was empty." : statusText);
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(raw);
  }
}
