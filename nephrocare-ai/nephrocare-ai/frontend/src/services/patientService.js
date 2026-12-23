import api from "./api";

export const updateProfile = (payload) => api.put("/patients/me", payload).then((r) => r.data);
export const getSummary = () => api.get("/patients/me/summary").then((r) => r.data);
