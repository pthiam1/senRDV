import { apiRequest } from "./client";
import type { Appointment } from "../types/models";

export const appointmentsApi = {
  list: (token: string) => apiRequest<Appointment[]>("/api/v1/appointments", { token }),

  create: (
    token: string,
    payload: {
      serviceId: string;
      siteId?: string;
      slotId?: string;
      appointmentAt: string;
      priority: "NORMAL" | "VIP" | "URGENCY";
      notes?: string;
    }
  ) =>
    apiRequest<{ message: string; appointment: Appointment; qrPayload: string }>("/api/v1/appointments", {
      method: "POST",
      token,
      body: payload,
    }),

  createPublic: (payload: {
    guestFullName: string;
    guestPhone: string;
    guestEmail?: string;
    serviceId: string;
    siteId?: string;
    slotId?: string;
    appointmentAt: string;
    priority: "NORMAL" | "VIP" | "URGENCY";
    notes?: string;
  }) =>
    apiRequest<{ message: string; appointment: Appointment; qrPayload: string }>("/api/v1/public/appointments", {
      method: "POST",
      body: payload,
    }),

  updateStatus: (token: string, appointmentId: string, status: "PENDING" | "CONFIRMED" | "CANCELLED" | "DONE") =>
    apiRequest<{ message: string; appointment: Appointment }>(`/api/v1/appointments/${appointmentId}/status`, {
      method: "PATCH",
      token,
      body: { status },
    }),

  reschedule: (token: string, appointmentId: string, appointmentAt: string, slotId?: string) =>
    apiRequest<{ message: string; appointment: Appointment }>(`/api/v1/appointments/${appointmentId}/reschedule`, {
      method: "PATCH",
      token,
      body: { appointmentAt, slotId },
    }),

  checkIn: (token: string, appointmentId: string) =>
    apiRequest<{ message: string; appointment: Appointment }>(`/api/v1/appointments/${appointmentId}/check-in`, {
      method: "PATCH",
      token,
    }),
};
