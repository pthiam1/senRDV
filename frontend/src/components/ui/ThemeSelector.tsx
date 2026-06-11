import { useThemeStore } from "../../stores/themeStore";

export function ThemeSelector() {
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  return (
    <select value={theme} onChange={(event) => setTheme(event.target.value as "senrdv" | "emerald" | "sunset")}>
      <option value="senrdv">Theme SenRDV</option>
      <option value="emerald">Theme Emerald</option>
      <option value="sunset">Theme Sunset</option>
    </select>
  );
}
