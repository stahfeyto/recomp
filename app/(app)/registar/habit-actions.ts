"use server";

import { refresh } from "next/cache";
import { getDb, schema } from "@/db";
import { todayISO } from "@/lib/dates";
import {
  checkHabitValue,
  DEFAULT_WATER_GOAL_L,
  HABITS,
  isValidISODate,
  PUSHUPS_GOAL,
  WATER_GOAL,
  type HabitKind,
} from "@/lib/habits";
import { requireSession } from "@/lib/session";

export type HabitResult = { ok: true } | { ok: false; message: string };

const FAILED = "Não foi possível guardar. Tenta de novo.";

/**
 * Grava a água (litros), o sono (horas) ou as flexões de um dia. `null` apaga
 * esse valor. Uma linha por dia: os outros hábitos desse dia não são tocados.
 */
export async function saveHabit(kind: HabitKind, date: string, value: number | null): Promise<HabitResult> {
  await requireSession();
  if (!Object.hasOwn(HABITS, kind)) return { ok: false, message: "Valor inválido." };
  if (!isValidISODate(date) || date > todayISO()) return { ok: false, message: "Data inválida." };
  const checked = checkHabitValue(kind, value);
  if (!checked.ok) return { ok: false, message: checked.error };

  const patch =
    kind === "water"
      ? { waterL: checked.value }
      : kind === "sleep"
        ? { sleepH: checked.value }
        : { pushups: checked.value };
  try {
    const db = await getDb();
    await db
      .insert(schema.dailyHabits)
      .values({ date, ...patch })
      .onConflictDoUpdate({ target: schema.dailyHabits.date, set: patch });
    refresh();
    return { ok: true };
  } catch (err) {
    console.error("[saveHabit]", err);
    return { ok: false, message: FAILED };
  }
}

/** Muda a meta diária de água (litros). */
export async function saveWaterGoal(liters: number): Promise<HabitResult> {
  await requireSession();
  if (typeof liters !== "number" || !Number.isFinite(liters) || liters < WATER_GOAL.min || liters > WATER_GOAL.max) {
    return { ok: false, message: `Entre ${String(WATER_GOAL.min).replace(".", ",")} e ${WATER_GOAL.max} L.` };
  }
  const waterGoalL = Math.round(liters * 100) / 100;
  try {
    const db = await getDb();
    await db
      .insert(schema.habitSettings)
      .values({ id: 1, waterGoalL })
      .onConflictDoUpdate({ target: schema.habitSettings.id, set: { waterGoalL } });
    refresh();
    return { ok: true };
  } catch (err) {
    console.error("[saveWaterGoal]", err);
    return { ok: false, message: FAILED };
  }
}

/** Muda a meta diária de flexões. */
export async function savePushupsGoal(count: number): Promise<HabitResult> {
  await requireSession();
  if (typeof count !== "number" || !Number.isInteger(count) || count < PUSHUPS_GOAL.min || count > PUSHUPS_GOAL.max) {
    return { ok: false, message: `Entre ${PUSHUPS_GOAL.min} e ${PUSHUPS_GOAL.max}.` };
  }
  try {
    const db = await getDb();
    // A linha das definições pode ainda não existir: nasce com a meta de água por omissão.
    await db
      .insert(schema.habitSettings)
      .values({ id: 1, waterGoalL: DEFAULT_WATER_GOAL_L, pushupsGoal: count })
      .onConflictDoUpdate({ target: schema.habitSettings.id, set: { pushupsGoal: count } });
    refresh();
    return { ok: true };
  } catch (err) {
    console.error("[savePushupsGoal]", err);
    return { ok: false, message: FAILED };
  }
}
