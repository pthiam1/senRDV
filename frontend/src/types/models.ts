export type UserRole = "ADMIN" | "AGENT" | "CITIZEN";

export type User = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  institution?: string | null;
};

export type Site = {
  id: string;
  name: string;
  address?: string | null;
  active?: boolean;
};

export type Service = {
  id: string;
  name: string;
  description?: string | null;
  dailyLimit: number;
  siteId?: string | null;
  active?: boolean;
};

export type Slot = {
  id: string;
  siteId: string;
  serviceId: string;
  startAt: string;
  endAt: string;
  capacity: number;
  active?: boolean;
};

export type Appointment = {
  id: string;
  referenceCode: string;
  serviceName: string;
  appointmentAt: string;
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "DONE";
  priority?: "NORMAL" | "VIP" | "URGENCY";
  notes?: string | null;
  checkInCode?: string | null;
};
