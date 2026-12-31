/**
 * Hábitos diários (água e sono): limites, passos e leitura dos valores.
 * Sem dependências de servidor: usado nas ações, nos componentes e nos testes.
 */
import { parseDecimal } from "./number";

export type HabitKind = "water" | "sleep";

export const HABITS = {
  water: { label: "Água", unit: "L", min: 0, max: 15, step: 0.25 },
  sleep: { label: "Sono", unit: "h", min: 0, max: 24, step: 0.5 },
} as const;

/** Meta de água por omissão, até o utilizador escolher a sua. */
export const DEFAULT_WATER_GOAL_L = 2.5;
export const WATER_GOAL = { min: 0.5, max: 10, step: 0.25 } as const;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidISODate(s: string): boolean {
  if (!ISO_DATE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

/**
 * Lê o valor de um hábito escrito pelo utilizador ("1,75", "7.5"). Vazio = apagar
 * o valor desse dia (null). Fora dos limites ou sem ser número = erro em PT.
 */
export function parseHabitValue(kind: HabitKind, raw: string): Parsed<number | null> {
  const h = HABITS[kind];
  if (raw.trim() === "") return { ok: true, value: null };
  const n = parseDecimal(raw);
  if (n === null) return { ok: false, error: `Escreve um número, por exemplo ${kind === "water" ? "1,5" : "7,5"}.` };
  if (n < h.min || n > h.max) return { ok: false, error: `Entre ${h.min} e ${h.max} ${h.unit}.` };
  return { ok: true, value: round2(n) };
}

/** Valida um número já lido (o que chega às ações do servidor). */
export function checkHabitValue(kind: HabitKind, value: unknown): Parsed<number | null> {
  const h = HABITS[kind];
  if (value === null) return { ok: true, value: null };
  if (typeof value !== "number" || !Number.isFinite(value)) return { ok: false, error: "Valor inválido." };
  if (value < h.min || value > h.max) return { ok: false, error: `Entre ${h.min} e ${h.max} ${h.unit}.` };
  return { ok: true, value: round2(value) };
}

export function parseWaterGoal(raw: string): Parsed<number> {
  const n = parseDecimal(raw);
  if (n === null) return { ok: false, error: "Escreve a meta em litros, por exemplo 2,5." };
  if (n < WATER_GOAL.min || n > WATER_GOAL.max) {
    return { ok: false, error: `Entre ${String(WATER_GOAL.min).replace(".", ",")} e ${WATER_GOAL.max} L.` };
  }
  return { ok: true, value: round2(n) };
}

/** Soma um passo (ou um valor rápido) sem sair dos limites nem acumular erros de vírgula. */
export function stepHabit(kind: HabitKind, current: number | null, delta: number): number {
  const h = HABITS[kind];
  return round2(Math.min(h.max, Math.max(h.min, (current ?? 0) + delta)));
}

/** Fração da meta de água cumprida, entre 0 e 1. */
export function waterProgress(waterL: number | null, goalL: number): number {
  if (!waterL || goalL <= 0) return 0;
  return Math.min(1, waterL / goalL);
}

/** "1,75", "7,5", "2": até duas casas, sem zeros a mais. */
export function formatHabit(n: number): string {
  return new Intl.NumberFormat("pt-PT", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n);
}

/** Palavra que o utilizador tem de escrever para apagar todas as medidas. */
export const RESET_WORD = "APAGAR";
