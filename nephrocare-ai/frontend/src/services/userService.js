import api from "./api";

export const updateMe = (payload) => api.put("/users/me", payload).then((r) => r.data);
export const changePassword = (current_password, new_password) =>
  api.post("/users/me/change-password", { current_password, new_password }).then((r) => r.data);

// ---- administrator ----
export const getAdminStats = () => api.get("/admin/stats").then((r) => r.data);
export const listUsers = (params) => api.get("/admin/users", { params }).then((r) => r.data);
export const setUserActive = (id, is_active) => api.patch(`/admin/users/${id}/active`, { is_active }).then((r) => r.data);
export const listAuditLogs = (params) => api.get("/admin/audit-logs", { params }).then((r) => r.data);
export const listAllAppointments = (params) => api.get("/admin/appointments", { params }).then((r) => r.data);
