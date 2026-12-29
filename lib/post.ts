export class RequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** POSTs JSON and returns the response body, throwing a readable message on failure. */
export async function post<T>(path: string, body: unknown = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Couldn't connect. Check your internet and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new RequestError(data?.error ?? "Something went wrong. Try again.", res.status);
  }
  return data as T;
}

export function messageOf(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong. Try again.";
}
