import { useEffect } from "react";
import type { ReactNode } from "react";
import { useThemeStore } from "../stores/themeStore";

type Props = { children: ReactNode };

export function ThemeProvider({ children }: Props) {
  const theme = useThemeStore((state) => state.theme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  return <>{children}</>;
}
