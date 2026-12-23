import api from "./api";

export const getContacts = () => api.get("/emergencies/contacts").then((r) => r.data);
export const getSymptoms = () => api.get("/emergencies/symptoms").then((r) => r.data);
export const screen = (payload) => api.post("/emergencies/screen", payload).then((r) => r.data);
export const getHistory = () => api.get("/emergencies").then((r) => r.data);
