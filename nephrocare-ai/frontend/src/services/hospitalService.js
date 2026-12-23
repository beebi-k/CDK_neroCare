import api from "./api";

export const searchHospitals = (params) => api.get("/hospitals", { params }).then((r) => r.data);
export const getHospital = (id) => api.get(`/hospitals/${id}`).then((r) => r.data);
export const nearbyGoogle = (lat, lng, radius_km = 10) =>
  api.get("/hospitals/nearby-google", { params: { lat, lng, radius_km } }).then((r) => r.data);

// administrator
export const adminListHospitals = () => api.get("/admin/hospitals").then((r) => r.data);
export const adminCreateHospital = (payload) => api.post("/admin/hospitals", payload).then((r) => r.data);
export const adminUpdateHospital = (id, payload) => api.put(`/admin/hospitals/${id}`, payload).then((r) => r.data);
export const adminDeleteHospital = (id) => api.delete(`/admin/hospitals/${id}`).then((r) => r.data);
