import type { z } from "zod";
import { env } from "@/env";

/** HTTP error from the API, keeping the status so callers can react to 401 or 404. */
export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`API responded ${status}`);
  }
}

/**
 * Calls an API route with the session cookie and validates the response with a shared schema.
 * `body` is sent as JSON. Pass `z.void()` as schema for routes that answer 204.
 */
export async function apiFetch<T extends z.ZodType>(
  path: string,
  schema: T,
  {
    method = "GET",
    body,
  }: { method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"; body?: unknown } = {},
): Promise<z.infer<T>> {
  const response = await fetch(`${env.NEXT_PUBLIC_API_URL}${path}`, {
    method,
    credentials: "include",
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new ApiError(response.status);
  return schema.parse(response.status === 204 ? undefined : await response.json());
}
