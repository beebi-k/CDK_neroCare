export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";
// Optional. Google "Maps Embed API" keys are meant to be public but MUST be restricted by HTTP referrer.
// Without it the app shows OpenStreetMap instead.
export const GOOGLE_MAPS_EMBED_KEY = import.meta.env.VITE_GOOGLE_MAPS_EMBED_KEY || "";
export const SUPPORT_EMAIL = "support@nephrocare.example";

export const ROLES = { PATIENT: "patient", DOCTOR: "doctor", ADMIN: "admin" };

export const ROLE_HOME = {
  patient: "/patient/dashboard",
  doctor: "/doctor/dashboard",
  admin: "/admin/dashboard",
};

// Typical adult reference ranges (vary by laboratory) - used only for colour hints, never as a diagnosis.
export const METRICS = [
  { key: "serum_creatinine", label: "Serum creatinine", unit: "mg/dL", min: 0.1, max: 25, step: 0.01, ref: [0.6, 1.3] },
  { key: "egfr", label: "eGFR", unit: "mL/min/1.73m²", min: 1, max: 200, step: 0.1, ref: [90, 200], hint: "Leave blank to calculate automatically (CKD-EPI 2021)" },
  { key: "blood_urea", label: "Blood urea", unit: "mg/dL", min: 1, max: 500, step: 0.1, ref: [15, 45] },
  { key: "blood_glucose", label: "Blood glucose", unit: "mg/dL", min: 20, max: 1000, step: 1, ref: [70, 140] },
  { key: "hemoglobin", label: "Hemoglobin", unit: "g/dL", min: 2, max: 25, step: 0.1, ref: [12, 17.5] },
  { key: "sodium", label: "Sodium", unit: "mmol/L", min: 100, max: 180, step: 0.1, ref: [135, 145] },
  { key: "potassium", label: "Potassium", unit: "mmol/L", min: 1.5, max: 9, step: 0.1, ref: [3.5, 5.0] },
  { key: "urine_albumin", label: "Urine albumin", unit: "mg/L", min: 0, max: 10000, step: 0.1, ref: [0, 30] },
  { key: "weight_kg", label: "Weight", unit: "kg", min: 2, max: 400, step: 0.1, ref: null },
];

export const APPOINTMENT_STATUS = {
  pending: { label: "Pending", color: "amber" },
  accepted: { label: "Accepted", color: "green" },
  rejected: { label: "Rejected", color: "red" },
  cancelled: { label: "Cancelled", color: "slate" },
  completed: { label: "Completed", color: "blue" },
};

export const RISK_LEVELS = {
  low: { label: "Lower estimated risk", color: "green" },
  moderate: { label: "Moderate estimated risk", color: "amber" },
  high: { label: "Higher estimated risk", color: "red" },
};

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
export const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];
export const AI_LANGUAGES = [
  { value: "en", label: "English" },
  { value: "hi", label: "हिन्दी (Hindi)" },
  { value: "te", label: "తెలుగు (Telugu)" },
];
