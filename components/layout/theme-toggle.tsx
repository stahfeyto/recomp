"use client";

import { Moon, Sun } from "lucide-react";
import { useState } from "react";
import { haptic } from "@/lib/haptics";
import { useHydrated } from "@/lib/use-hydrated";

export type Theme = "light" | "dark";

export const THEME_KEY = "recomp-theme";
const META_COLOR: Record<Theme, string> = { light: "#ffffff", dark: "#0a0910" };

/** Aplica o tema ao documento (atributo em <html>, cor da barra do telemóvel) e guarda-o. */
export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", META_COLOR[theme]);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // sem localStorage: o tema vale só para esta página
  }
}

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

/**
 * Botão claro/escuro no cabeçalho. O tema é lido antes do primeiro paint por um
 * script no layout (sem "piscar"); aqui só se alterna e se guarda a escolha.
 */
export function ThemeToggle() {
  const hydrated = useHydrated();
  // Lê o que o script de arranque já aplicou. No servidor não há documento (fica
  // "light"), mas até à hidratação só se mostra o espaço reservado, por isso o
  // HTML do servidor e o primeiro render do browser coincidem.
  const [theme, setTheme] = useState<Theme>(() => (typeof document === "undefined" ? "light" : currentTheme()));

  if (!hydrated) return <span className="btn btn--secondary btn--icon" aria-hidden="true" />;

  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className="btn btn--secondary btn--icon theme-toggle"
      aria-label={next === "dark" ? "Mudar para o tema escuro" : "Mudar para o tema claro"}
      title={next === "dark" ? "Tema escuro" : "Tema claro"}
      onClick={() => {
        haptic(6);
        applyTheme(next);
        setTheme(next);
      }}
    >
      {theme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </button>
  );
}
