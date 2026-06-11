import { apiRequest } from "./client";
import type { User } from "../types/models";

export const adminApi = {
  summary: (token: string) => apiRequest<Record<string, unknown>>("/api/v1/admin/appointments/summary", { token }),
  listAgents: (token: string) => apiRequest<User[]>("/api/v1/admin/agents", { token }),

  createAgent: (
    token: string,
    payload: { fullName: string; email: string; password: string; phone?: string; institution?: string }
  ) => apiRequest<{ message: string }>("/api/v1/admin/agents", { method: "POST", token, body: payload }),

  createSite: (token: string, payload: { name: string; address?: string }) =>
    apiRequest<{ message: string }>("/api/v1/admin/sites", { method: "POST", token, body: payload }),

  createService: (token: string, payload: { name: string; description?: string; dailyLimit: number; siteId?: string }) =>
    apiRequest<{ message: string }>("/api/v1/admin/services", { method: "POST", token, body: payload }),

  createSlot: (
    token: string,
    payload: { siteId: string; serviceId: string; startAt: string; endAt: string; capacity: number }
  ) => apiRequest<{ message: string }>("/api/v1/admin/slots", { method: "POST", token, body: payload }),

  updateDailyLimit: (token: string, serviceId: string, dailyLimit: number) =>
    apiRequest<{ message: string }>(`/api/v1/admin/services/${serviceId}/daily-limit`, {
      method: "PATCH",
      token,
      body: { dailyLimit },
    }),

  exportCsvUrl: () => `${import.meta.env.VITE_API_BASE_URL ?? ""}/api/v1/admin/appointments/export.csv`,
};
