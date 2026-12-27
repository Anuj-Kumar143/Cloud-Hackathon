const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  baseUrl: API_BASE,
  getConfig: () => request("/api/config"),
  estimate: (workload) =>
    request("/api/estimate", { method: "POST", body: JSON.stringify(workload) }),
  listScenarios: () => request("/api/scenarios"),
  getScenario: (id) => request(`/api/scenarios/${encodeURIComponent(id)}`),
  saveScenario: (workload) =>
    request("/api/scenarios", { method: "POST", body: JSON.stringify(workload) }),
  deleteScenario: (id) =>
    request(`/api/scenarios/${encodeURIComponent(id)}`, { method: "DELETE" }),
  compareScenarios: (a, b) =>
    request(`/api/scenarios/compare?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`),
  health: () => request("/health"),
};

export function formatINR(value) {
  const num = Number(value) || 0;
  return `₹${num.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}
