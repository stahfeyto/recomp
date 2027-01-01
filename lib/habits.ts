/**
 * Hábitos diários (água, sono e flexões): limites, passos e leitura dos valores.
 * Sem dependências de servidor: usado nas ações, nos componentes e nos testes.
 */
import { isoToTime } from "./calculations";
import { movingAverage, shiftISODate, type Point } from "./metrics";
import { parseDecimal } from "./number";

export type HabitKind = "water" | "sleep" | "pushups";

export const HABITS = {
  water: { label: "Água", unit: "L", min: 0, max: 15, step: 0.25 },
  sleep: { label: "Sono", unit: "h", min: 0, max: 24, step: 0.5 },
  // sem unidade: é uma contagem, sempre em números inteiros
  pushups: { label: "Flexões", unit: "", min: 0, max: 2000, step: 5 },
} as const;

/** Hábitos que só aceitam números inteiros. */
const WHOLE: Record<HabitKind, boolean> = { water: false, sleep: false, pushups: true };
const EXAMPLE: Record<HabitKind, string> = { water: "1,5", sleep: "7,5", pushups: "20" };
const withUnit = (text: string, unit: string) => (unit ? `${text} ${unit}` : text);

/** Meta de água por omissão, até o utilizador escolher a sua. */
export const DEFAULT_WATER_GOAL_L = 2.5;
export const WATER_GOAL = { min: 0.5, max: 10, step: 0.25 } as const;

/** Meta de flexões por omissão (a que o utilizador pediu: 50 por dia). */
export const DEFAULT_PUSHUPS_GOAL = 50;
export const PUSHUPS_GOAL = { min: 1, max: 1000 } as const;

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
  if (n === null) return { ok: false, error: `Escreve um número, por exemplo ${EXAMPLE[kind]}.` };
  if (WHOLE[kind] && !Number.isInteger(n))
    return { ok: false, error: `Escreve um número inteiro, por exemplo ${EXAMPLE[kind]}.` };
  if (n < h.min || n > h.max) return { ok: false, error: `${withUnit(`Entre ${h.min} e ${h.max}`, h.unit)}.` };
  return { ok: true, value: round2(n) };
}

/** Valida um número já lido (o que chega às ações do servidor). */
export function checkHabitValue(kind: HabitKind, value: unknown): Parsed<number | null> {
  const h = HABITS[kind];
  if (value === null) return { ok: true, value: null };
  if (typeof value !== "number" || !Number.isFinite(value)) return { ok: false, error: "Valor inválido." };
  if (WHOLE[kind] && !Number.isInteger(value)) return { ok: false, error: "Valor inválido." };
  if (value < h.min || value > h.max) return { ok: false, error: `${withUnit(`Entre ${h.min} e ${h.max}`, h.unit)}.` };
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

export function parsePushupsGoal(raw: string): Parsed<number> {
  const n = parseDecimal(raw);
  if (n === null || !Number.isInteger(n))
    return { ok: false, error: "Escreve a meta em flexões por dia, por exemplo 50." };
  if (n < PUSHUPS_GOAL.min || n > PUSHUPS_GOAL.max)
    return { ok: false, error: `Entre ${PUSHUPS_GOAL.min} e ${PUSHUPS_GOAL.max}.` };
  return { ok: true, value: n };
}

/** Soma um passo (ou um valor rápido) sem sair dos limites nem acumular erros de vírgula. */
export function stepHabit(kind: HabitKind, current: number | null, delta: number): number {
  const h = HABITS[kind];
  return round2(Math.min(h.max, Math.max(h.min, (current ?? 0) + delta)));
}

/** Fração da meta cumprida (água ou flexões), entre 0 e 1. */
export function goalProgress(value: number | null, goal: number): number {
  if (!value || goal <= 0) return 0;
  return Math.min(1, value / goal);
}

/** "1,75", "7,5", "2": até duas casas, sem zeros a mais. */
export function formatHabit(n: number): string {
  return new Intl.NumberFormat("pt-PT", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n);
}

/** Um dia num gráfico de hábitos: o valor desse dia e a média de 7 dias nesse dia. */
export type HabitDayRow = {
  t: number;
  /** null = dia sem registo (fica sem barra). */
  value: number | null;
  avg: number | null;
  /** Dias com registo na janela de 7 dias (0 quando não há média). */
  count: number;
};

/** No máximo este número de dias num gráfico (o resto do histórico fica de fora). */
export const HABIT_CHART_MAX_DAYS = 400;

/**
 * Uma linha por dia entre `from` e `to` (inclusive): os dias sem registo vêm com
 * `value: null`. A média de 7 dias é calculada sobre a série inteira (conta com os
 * dias antes do período) e só existe nos dias com registo.
 */
export function habitDayRows(points: ReadonlyArray<Point>, from: string, to: string): HabitDayRow[] {
  const byDate = new Map(
    movingAverage(points).map((ma, i) => [ma.date, { value: points[i].value, avg: ma.value, count: ma.count }]),
  );
  const rows: HabitDayRow[] = [];
  let day = from;
  // Períodos muito longos: fica-se com os dias mais recentes.
  if (isoToTime(to) - isoToTime(from) > (HABIT_CHART_MAX_DAYS - 1) * 864e5)
    day = shiftISODate(to, -(HABIT_CHART_MAX_DAYS - 1));
  while (day <= to) {
    const hit = byDate.get(day);
    rows.push({ t: isoToTime(day), value: hit?.value ?? null, avg: hit?.avg ?? null, count: hit?.count ?? 0 });
    day = shiftISODate(day, 1);
  }
  return rows;
}

/** Palavra que o utilizador tem de escrever para apagar todas as medidas. */
export const RESET_WORD = "APAGAR";
