export type RequestResult<T> =
  | {ok: true; data: T}
  | {ok: false; error: string; fields?: Record<string, string>};

/** Sends JSON or a form to our own API and always resolves with something a person can read. */
export async function requestJson<T = unknown>(
  url: string,
  method: "POST" | "PUT" | "DELETE",
  body?: unknown,
): Promise<RequestResult<T>> {
  const isForm = body instanceof FormData;

  try {
    const response = await fetch(url, {
      method,
      headers: body && !isForm ? {"Content-Type": "application/json"} : undefined,
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
    const payload = await response.json().catch(() => null);

    if (response.ok) return {ok: true, data: payload as T};
    return {
      ok: false,
      error: payload?.error ?? "Something went wrong on the server. Try again.",
      fields: payload?.fields,
    };
  } catch {
    return {ok: false, error: "Couldn't reach the server. Check your connection and try again."};
  }
}
