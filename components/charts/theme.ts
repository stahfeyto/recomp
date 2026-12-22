import { formatDayMonth } from "@/lib/format";

/**
 * Cores dos gráficos (tema claro, superfície branca).
 * Violeta = série principal (média de 7 dias, medidas); lima escuro = segunda
 * série (braço) e limiares. Separam-se bem em matiz e luminosidade.
 */
export const CHART = {
  violet: "#7D39EB",
  lime: "#6FA300",
  grid: "rgba(21, 16, 42, 0.08)",
  axis: "#625C78",
  surface: "#FFFFFF",
  annotation: "rgba(98, 92, 120, 0.45)",
  threshold: "#4F7A00",
  dot: "rgba(98, 92, 120, 0.6)",
} as const;

export const axisTick = { fill: CHART.axis, fontSize: 12 } as const;

/** Rótulo do eixo do tempo: "8 nov." */
export function timeTick(t: number): string {
  return formatDayMonth(new Date(t).toISOString().slice(0, 10));
}

/** Margens comuns (espaço para o rótulo no fim das linhas). */
export const chartMargin = { top: 12, right: 16, bottom: 4, left: 0 } as const;
