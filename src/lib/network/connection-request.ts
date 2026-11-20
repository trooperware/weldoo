export class ConnectionRequestError extends Error {
  constructor(message: string, public readonly status: number) { super(message); }
}

// Both connection surfaces handle transport, invalid JSON and stale state consistently.
export async function connectionRequest(url: string, method: "DELETE" | "PATCH" | "POST", body?: object) {
  let response: Response;
  try {
    response = await fetch(url, { method, body: body ? JSON.stringify(body) : undefined, headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(15000) });
  } catch {
    throw new ConnectionRequestError("Could not reach Weldoo. Refresh to check the request before trying again.", 0);
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.status !== "success" || method === "POST" && typeof payload.connectionId !== "string") {
    throw new ConnectionRequestError(typeof payload?.message === "string" ? payload.message : "Could not confirm the change. Refresh to check the request.", response.status);
  }
  return payload as { connectionId?: string; message?: string; status: "success" };
}
