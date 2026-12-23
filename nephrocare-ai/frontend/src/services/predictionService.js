import api from "./api";

export const getModelInfo = () => api.get("/predictions/model-info").then((r) => r.data);
export const predict = (features) => api.post("/predictions", features).then((r) => r.data);
export const getHistory = (limit = 50) => api.get("/predictions", { params: { limit } }).then((r) => r.data);
export const getPrediction = (id) => api.get(`/predictions/${id}`).then((r) => r.data);
