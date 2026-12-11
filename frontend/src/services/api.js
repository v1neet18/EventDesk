const baseUrl = (import.meta.env.VITE_API_BASE_URL || "http://localhost:3001").replace(/\/+$/, "");

export async function requestApi(path, { body, method = "GET", signal } = {}) {
  let response;

  try {
    response = await fetch(`${baseUrl}/api${path}`, {
      method,
      credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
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
