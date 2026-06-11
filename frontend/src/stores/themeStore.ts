import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ThemeName = "senrdv" | "emerald" | "sunset";

type ThemeState = {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
};

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: "senrdv",
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: "senrdv-theme",
    }
  )
);
