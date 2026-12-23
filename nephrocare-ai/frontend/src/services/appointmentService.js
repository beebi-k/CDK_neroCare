import api from "./api";

export const requestAppointment = (payload) => api.post("/appointments", payload).then((r) => r.data);
export const listAppointments = (status) => api.get("/appointments", { params: status ? { status } : {} }).then((r) => r.data);
export const updateStatus = (id, status, note) => api.patch(`/appointments/${id}/status`, { status, note }).then((r) => r.data);
export const updateSharing = (id, share_records) => api.patch(`/appointments/${id}/sharing`, { share_records }).then((r) => r.data);
export const saveConsultation = (id, payload) => api.post(`/appointments/${id}/consultation`, payload).then((r) => r.data);
export const getConsultation = (id) => api.get(`/appointments/${id}/consultation`).then((r) => r.data);
