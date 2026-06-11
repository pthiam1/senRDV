import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "../types/models";

type AuthState = {
  token: string;
  user: User | null;
  setSession: (token: string, user: User) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: "",
      user: null,
      setSession: (token, user) => set({ token, user }),
      logout: () => set({ token: "", user: null }),
    }),
    {
      name: "senrdv-auth",
    }
  )
);
