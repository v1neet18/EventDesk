const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? "http://localhost:3001" : "")).replace(/\/+$/, "");

export async function requestApi(path, { body, method = "GET", signal } = {}) {
  let response;
  const isMultipart = body instanceof FormData;

  try {
    response = await fetch(`${baseUrl}/api${path}`, {
      method,
      credentials: "include",
      headers: body && !isMultipart ? { "Content-Type": "application/json" } : undefined,
      body: body && !isMultipart ? JSON.stringify(body) : body,
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Could not reach the EventDesk API. Check that the backend is running.", { cause: error });
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(result?.message || "The request failed. Try again.");
    error.status = response.status;
    error.details = result?.errors ?? [];
    throw error;
  }

  if (!result?.success) {
    throw new Error("The API returned an unexpected response.");
  }

  return result.data;
}

export async function downloadApi(path) {
  const response = await fetch(`${baseUrl}/api${path}`, { credentials: "include" });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.message || "Could not export participants.");
  }
  return response.blob();
}
