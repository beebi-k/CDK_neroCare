import api from "./api";

// patient-facing
export const searchDoctors = (params) => api.get("/doctors", { params }).then((r) => r.data);
export const getDoctor = (id) => api.get(`/doctors/${id}`).then((r) => r.data);

// doctor-facing
export const getMySummary = () => api.get("/doctors/me/summary").then((r) => r.data);
export const updateMyProfile = (payload) => api.put("/doctors/me", payload).then((r) => r.data);
export const getMyPatients = () => api.get("/doctors/me/patients").then((r) => r.data);
export const getPatientDetails = (patientId) => api.get(`/doctors/me/patients/${patientId}`).then((r) => r.data);

// administrator
export const listDoctorsAdmin = (status) => api.get("/admin/doctors", { params: status ? { status } : {} }).then((r) => r.data);
export const verifyDoctor = (id, status, note) =>
  api.patch(`/admin/doctors/${id}/verification`, { status, note }).then((r) => r.data);
