export function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export const formatShortDate = (value) =>
  new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

export function formatNumber(value, digits = 1) {
  if (value === null || value === undefined || value === "") return "—";
  return Number(value).toLocaleString("en-IN", { maximumFractionDigits: digits });
}

export const formatPercent = (p) => `${Math.round(p * 100)}%`;
export const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function initials(name = "") {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Reads a typical-range hint: returns 'normal' | 'high' | 'low' | null */
export function rangeStatus(value, ref) {
  if (value === null || value === undefined || !ref) return null;
  if (value < ref[0]) return "low";
  if (value > ref[1]) return "high";
  return "normal";
}

/** Records (any order) -> ascending chart rows [{date, label, <keys>}] */
export function toSeries(records = [], keys = []) {
  return [...records]
    .sort((a, b) => new Date(a.measured_at) - new Date(b.measured_at))
    .map((r) => {
      const row = { id: r.id, date: r.measured_at, label: formatShortDate(r.measured_at) };
      keys.forEach((k) => {
        row[k] = r[k] ?? null;
      });
      return row;
    })
    .filter((row) => keys.some((k) => row[k] !== null));
}
