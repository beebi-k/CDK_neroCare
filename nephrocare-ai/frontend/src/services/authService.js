import api, { csrfHeaders, refreshSession, setAccessToken } from "./api";

export async function register(payload) {
  const { data } = await api.post("/auth/register", payload);
  return data;
}

export async function login(email, password) {
  const { data } = await api.post("/auth/login", { email, password });
  setAccessToken(data.access_token);
  return data.user;
}

export async function logout() {
  try {
    await api.post("/auth/logout", null, { headers: csrfHeaders });
  } finally {
    setAccessToken(null);
  }
}

/** Called on page load: uses the HttpOnly refresh cookie to restore the session. */
export async function restoreSession() {
  try {
    const data = await refreshSession();
    return data.user;
  } catch {
    setAccessToken(null);
    return null;
  }
}

export async function getCurrentUser() {
  const { data } = await api.get("/auth/me");
  return data;
}

export async function forgotPassword(email) {
  const { data } = await api.post("/auth/forgot-password", { email });
  return data;
}

export async function resetPassword(token, new_password) {
  const { data } = await api.post("/auth/reset-password", { token, new_password });
  return data;
}

export async function verifyEmail(token) {
  const { data } = await api.post("/auth/verify-email", { token });
  return data;
}
