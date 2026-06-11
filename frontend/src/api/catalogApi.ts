import { apiRequest } from "./client";
import type { Service, Site, Slot } from "../types/models";

export const catalogApi = {
  getSites: () => apiRequest<Site[]>("/api/v1/catalog/sites"),
  getServices: (siteId?: string) =>
    apiRequest<Service[]>(`/api/v1/catalog/services${siteId ? `?siteId=${siteId}` : ""}`),
  getSlots: (siteId?: string, serviceId?: string) => {
    const query = new URLSearchParams();
    if (siteId) query.set("siteId", siteId);
    if (serviceId) query.set("serviceId", serviceId);
    const qs = query.toString();
    return apiRequest<Slot[]>(`/api/v1/catalog/slots${qs ? `?${qs}` : ""}`);
  },
};
