const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

export async function apiFetch<T = unknown>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

// Campaigns
export const getCampaigns = (page = 1) => apiFetch(`/campaigns?page=${page}`);
export const getCampaign = (id: number) => apiFetch(`/campaigns/${id}`);
export const createCampaign = (data: { name: string; reference_url?: string; urls: string[] }) =>
  apiFetch("/campaigns", { method: "POST", body: JSON.stringify(data) });
export const startCampaign = (id: number) =>
  apiFetch(`/campaigns/${id}/start`, { method: "POST" });
export const getCampaignResults = (id: number, page = 1) =>
  apiFetch(`/campaigns/${id}/results?page=${page}`);

// URLs
export const getUrls = (page = 1) => apiFetch(`/urls?page=${page}`);
export const bulkImportUrls = (urls: string[]) =>
  apiFetch("/urls", { method: "POST", body: JSON.stringify({ urls }) });
export const deleteUrl = (id: number) =>
  apiFetch(`/urls/${id}`, { method: "DELETE" });
export const exportUrlsCsv = () => apiFetch<string>("/urls/export");

// Config
export const getConfigs = () => apiFetch("/config");
export const getConfig = (key: string) => apiFetch(`/config/${key}`);
export const upsertConfig = (key: string, value: unknown, description?: string) =>
  apiFetch("/config", { method: "POST", body: JSON.stringify({ key, value, description }) });

// Jobs
export const getJobs = (page = 1) => apiFetch(`/jobs?page=${page}`);
export const cancelJob = (id: string) =>
  apiFetch(`/jobs/${id}/cancel`, { method: "POST" });

// Stats
export const getDashboardStats = () => apiFetch("/stats/dashboard");
export const getCostStats = () => apiFetch("/stats/costs");
