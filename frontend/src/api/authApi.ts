import { apiRequest } from "./client";
import type { User, UserRole } from "../types/models";

type AuthResponse = {
  token: string;
  user: User;
};

export const authApi = {
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    role?: UserRole;
    institution?: string;
  }) => apiRequest<AuthResponse>("/api/v1/auth/register", { method: "POST", body: payload }),

  login: (payload: { email: string; password: string }) =>
    apiRequest<AuthResponse>("/api/v1/auth/login", { method: "POST", body: payload }),

  me: (token: string) => apiRequest<User>("/api/v1/auth/me", { token }),
};
