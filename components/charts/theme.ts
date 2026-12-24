import { formatDayMonth } from "@/lib/format";

/**
 * Cores dos gráficos: vêm dos tokens do tema (claro/escuro) em globals.css.
 * `primary` = série principal (média de 7 dias, medidas); `second` = segunda
 * série (braço) e limiares. As variáveis CSS funcionam nos atributos do SVG.
 */
export const CHART = {
  primary: "var(--chart-primary)",
  second: "var(--chart-second)",
  grid: "var(--chart-grid)",
  axis: "var(--chart-axis)",
  surface: "var(--chart-surface)",
  annotation: "var(--chart-annotation)",
  threshold: "var(--chart-threshold)",
  dot: "var(--chart-dot)",
} as const;

export const axisTick = { fill: CHART.axis, fontSize: 12 } as const;

/** Rótulo do eixo do tempo: "8 nov." */
export function timeTick(t: number): string {
  return formatDayMonth(new Date(t).toISOString().slice(0, 10));
}

/** Margens comuns (espaço para o rótulo no fim das linhas). */
export const chartMargin = { top: 12, right: 16, bottom: 4, left: 0 } as const;
