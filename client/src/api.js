// The address of the NestJS backend, read from client/.env
// export const API_URL = import.meta.env.VITE_API_URL;

// any slash at the end of the address is removed, so "https://api.com/" and "https://api.com" both work
export const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

// One function does every request. It returns the answer, or throws an Error
// with a message that is safe to show on the page.
async function request(method, path, body, token) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Could not reach the server. Is it running?");
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // the answer had no JSON body
  }

  if (!res.ok) {
    if (res.status === 429) {
      throw new Error("Too many attempts. Please wait a minute and try again.");
    }
    if (res.status === 401 && token) {
      throw new Error("Your session has expired. Please log in again.");
    }
    if (res.status === 403) {
      throw new Error("You do not have permission to do that.");
    }
    // Nest sends either one message or a list of validation messages
    const message = Array.isArray(data?.message) ? data.message.join(". ") : data?.message;
    throw new Error(message || "Something went wrong. Please try again.");
  }

  return data;
}

export const getJson = (path, token) => request("GET", path, undefined, token);
export const postJson = (path, body, token) => request("POST", path, body, token);
export const patchJson = (path, body, token) => request("PATCH", path, body, token);
export const deleteJson = (path, token) => request("DELETE", path, undefined, token);
