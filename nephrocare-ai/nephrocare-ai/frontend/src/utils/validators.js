export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((v || "").trim());
export const isPhone = (v) => !v || /^\+?[0-9][0-9\s-]{6,18}$/.test(v.trim());

export function passwordError(pw) {
  if (!pw) return "Password is required";
  if (pw.length < 8) return "Password must be at least 8 characters";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Use at least one letter and one number";
  return null;
}

export function validateLogin({ email, password }) {
  const e = {};
  if (!isEmail(email)) e.email = "Enter a valid email address";
  if (!password) e.password = "Password is required";
  return e;
}

export function validateRegister(v) {
  const e = {};
  if (!v.full_name || v.full_name.trim().length < 2) e.full_name = "Enter your full name";
  if (!isEmail(v.email)) e.email = "Enter a valid email address";
  const pe = passwordError(v.password);
  if (pe) e.password = pe;
  if (v.confirm_password !== v.password) e.confirm_password = "Passwords do not match";
  if (!isPhone(v.phone)) e.phone = "Enter a valid phone number";
  if (v.role === "doctor") {
    if (!v.specialization?.trim()) e.specialization = "Specialization is required";
    if (!v.qualifications?.trim()) e.qualifications = "Qualifications are required";
    if (!v.registration_number?.trim()) e.registration_number = "Medical registration number is required";
  }
  if (v.date_of_birth && new Date(v.date_of_birth) > new Date()) e.date_of_birth = "Date of birth cannot be in the future";
  return e;
}

export function validateNumberField(value, { min, max, label, required = false }) {
  if (value === "" || value === null || value === undefined) return required ? `${label} is required` : null;
  const n = Number(value);
  if (Number.isNaN(n)) return `${label} must be a number`;
  if (n < min || n > max) return `${label} must be between ${min} and ${max}`;
  return null;
}
