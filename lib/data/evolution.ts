import "server-only";
import { asc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { todayISO } from "@/lib/dates";
import { DEFAULT_PUSHUPS_GOAL, DEFAULT_WATER_GOAL_L } from "@/lib/habits";
import { requireSession } from "@/lib/session";

/**
 * Água, sono e flexões por dia e as metas. Se as tabelas ainda não existirem nesta
 * base (migração por aplicar), devolve `null`: a página fica sem esses gráficos.
 */
async function readHabitHistory() {
  try {
    const db = await getDb();
    const [days, [settings]] = await Promise.all([
      db
        .select({
          date: schema.dailyHabits.date,
          waterL: schema.dailyHabits.waterL,
          sleepH: schema.dailyHabits.sleepH,
          pushups: schema.dailyHabits.pushups,
        })
        .from(schema.dailyHabits)
        .orderBy(asc(schema.dailyHabits.date)),
      db
        .select({ waterGoalL: schema.habitSettings.waterGoalL, pushupsGoal: schema.habitSettings.pushupsGoal })
        .from(schema.habitSettings)
        .limit(1),
    ]);
    return {
      days,
      waterGoalL: settings?.waterGoalL ?? DEFAULT_WATER_GOAL_L,
      pushupsGoal: settings?.pushupsGoal ?? DEFAULT_PUSHUPS_GOAL,
    };
  } catch (err) {
    console.warn("[daily_habits] indisponível:", err instanceof Error ? err.message : err);
    return null;
  }
}

/** Dados da página Evolução: todo o histórico (é pequeno; os filtros correm no cliente). */
export async function getEvolutionData() {
  await requireSession();
  const db = await getDb();
  const [measurementRows, weights, goals, profileRows, habits] = await Promise.all([
    db.select().from(schema.measurements).orderBy(asc(schema.measurements.date)),
    db
      .select({ date: schema.dailyWeights.date, weightKg: schema.dailyWeights.weightKg })
      .from(schema.dailyWeights)
      .orderBy(asc(schema.dailyWeights.date)),
    db
      .select({
        date: schema.nutritionGoals.effectiveFrom,
        label: schema.nutritionGoals.label,
        calories: schema.nutritionGoals.calories,
      })
      .from(schema.nutritionGoals)
      .orderBy(asc(schema.nutritionGoals.effectiveFrom)),
    db.select({ heightCm: schema.profile.heightCm }).from(schema.profile).limit(1),
    readHabitHistory(),
  ]);

  return {
    today: todayISO(),
    measurements: measurementRows.map(({ createdAt: _c, updatedAt: _u, notes: _n, ...rest }) => rest),
    weights,
    goals,
    heightCm: profileRows[0]?.heightCm ?? null,
    /** null se as tabelas de hábitos ainda não existirem nesta base. */
    habits,
  };
}

export type EvolutionData = Awaited<ReturnType<typeof getEvolutionData>>;
export type EvolutionMeasurement = EvolutionData["measurements"][number];
