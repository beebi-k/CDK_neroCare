const pad = (n) => String(n).padStart(2, "0");

/** Date -> value for <input type="datetime-local"> in the user's local time. */
export function toLocalInput(date = new Date()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const toISO = (localValue) => (localValue ? new Date(localValue).toISOString() : null);
export const todayInput = () => toLocalInput().slice(0, 10);
export const minAppointmentInput = () => toLocalInput(new Date(Date.now() + 60 * 60 * 1000));

export function ageFromDob(dob) {
  if (!dob) return null;
  const d = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) age -= 1;
  return age;
}
