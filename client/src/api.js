// The address of the NestJS backend, read from client/.env
export const API_URL = import.meta.env.VITE_API_URL;

// Sends a POST request with JSON. Returns the answer, or throws an Error
// with a message that is safe to show on the page.
export async function postJson(path, body) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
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
    // Nest sends either one message or a list of validation messages
    const message = Array.isArray(data?.message) ? data.message.join(". ") : data?.message;
    throw new Error(message || "Something went wrong. Please try again.");
  }

  return data;
}