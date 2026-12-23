import api from "./api";

export const chat = (payload) => api.post("/ai-assistant/chat", payload).then((r) => r.data);
