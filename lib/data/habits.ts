import "server-only";
import { count, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { todayISO } from "@/lib/dates";
import { DEFAULT_PUSHUPS_GOAL, DEFAULT_WATER_GOAL_L } from "@/lib/habits";
import { requireSession } from "@/lib/session";

export type HabitsToday = {
  /** false se as tabelas ainda não existirem nesta base (migração por aplicar). */
  available: boolean;
  today: string;
  waterL: number | null;
  sleepH: number | null;
  pushups: number | null;
  waterGoalL: number;
  pushupsGoal: number;
};

/**
 * Água, sono e flexões de hoje e as metas. Se as tabelas (ou as colunas mais
 * recentes) ainda não existirem nesta base, devolve `available: false` em vez de
 * partir a página.
 */
export async function readHabitsToday(today: string): Promise<HabitsToday> {
  try {
    const db = await getDb();
    const [[row], [settings]] = await Promise.all([
      db.select().from(schema.dailyHabits).where(eq(schema.dailyHabits.date, today)).limit(1),
      db.select().from(schema.habitSettings).limit(1),
    ]);
    return {
      available: true,
      today,
      waterL: row?.waterL ?? null,
      sleepH: row?.sleepH ?? null,
      pushups: row?.pushups ?? null,
      waterGoalL: settings?.waterGoalL ?? DEFAULT_WATER_GOAL_L,
      pushupsGoal: settings?.pushupsGoal ?? DEFAULT_PUSHUPS_GOAL,
    };
  } catch (err) {
    console.warn("[daily_habits] indisponível:", err instanceof Error ? err.message : err);
    return {
      available: false,
      today,
      waterL: null,
      sleepH: null,
      pushups: null,
      waterGoalL: DEFAULT_WATER_GOAL_L,
      pushupsGoal: DEFAULT_PUSHUPS_GOAL,
    };
  }
}

export async function getHabitsToday(): Promise<HabitsToday> {
  await requireSession();
  return readHabitsToday(todayISO());
}

export type TrackingCounts = { measurements: number; dailyWeights: number; habitDays: number };

/** Quantos registos existem (para o aviso antes de apagar tudo). */
export async function getTrackingCounts(): Promise<TrackingCounts> {
  await requireSession();
  const db = await getDb();
  const [[m], [w]] = await Promise.all([
    db.select({ n: count() }).from(schema.measurements),
    db.select({ n: count() }).from(schema.dailyWeights),
  ]);
  let habitDays = 0;
  try {
    const [h] = await db.select({ n: count() }).from(schema.dailyHabits);
    habitDays = h.n;
  } catch {
    // tabela ainda por criar nesta base
  }
  return { measurements: m.n, dailyWeights: w.n, habitDays };
}
