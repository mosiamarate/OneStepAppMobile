import type { User } from "@firebase/auth";

import { getMobileEnvironment } from "@/lib/env";

function getErrorMessage(body: unknown, status: number): string {
  if (typeof body === "object" && body !== null && "error" in body) {
    const { error } = body;
    if (typeof error === "string") {
      return error;
    }
  }

  return `The server request failed (${status}).`;
}

export async function requestApi(
  path: string,
  options: RequestInit = {},
  user?: User
): Promise<unknown> {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error("API paths must be relative to the configured API base URL.");
  }

  const { apiBaseUrl } = getMobileEnvironment();
  const headers = new Headers(options.headers);

  if (user) {
    headers.set("authorization", `Bearer ${await user.getIdToken()}`);
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers,
  });
  if (!response.headers.get("content-type")?.includes("application/json")) {
    if (!response.ok) {
      throw new Error(`The server request failed (${response.status}).`);
    }
    throw new Error("The server returned an unexpected response.");
  }
  const body: unknown = await response.json();

  if (!response.ok) {
    throw new Error(getErrorMessage(body, response.status));
  }

  return body;
}
