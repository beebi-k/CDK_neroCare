import api from "./api";

export const listRecords = (params) => api.get("/health-records", { params }).then((r) => r.data);
export const getLatestRecord = () => api.get("/health-records/latest").then((r) => r.data);
export const getRecord = (id) => api.get(`/health-records/${id}`).then((r) => r.data);
export const createRecord = (payload) => api.post("/health-records", payload).then((r) => r.data);
export const updateRecord = (id, payload) => api.put(`/health-records/${id}`, payload).then((r) => r.data);
export const deleteRecord = (id) => api.delete(`/health-records/${id}`).then((r) => r.data);

export const listReports = () => api.get("/health-records/reports").then((r) => r.data);
export function uploadReport({ file, title, report_date, notes }) {
  const form = new FormData();
  form.append("file", file);
  form.append("title", title);
  if (report_date) form.append("report_date", report_date);
  if (notes) form.append("notes", notes);
  return api.post("/health-records/reports", form).then((r) => r.data);
}
export const downloadReport = (id) =>
  api.get(`/health-records/reports/${id}/download`, { responseType: "blob" }).then((r) => r.data);
export const deleteReport = (id) => api.delete(`/health-records/reports/${id}`).then((r) => r.data);
