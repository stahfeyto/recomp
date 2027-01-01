"use server";

import { refresh } from "next/cache";
import { getDb, schema } from "@/db";
import { RESET_WORD } from "@/lib/habits";
import { requireSession } from "@/lib/session";

/** Cópia de tudo o que o "Apagar todas as medidas" apaga. */
export type TrackingSnapshot = {
  exportedAt: string;
  tables: {
    measurements: (typeof schema.measurements.$inferSelect)[];
    daily_weights: (typeof schema.dailyWeights.$inferSelect)[];
    daily_habits: (typeof schema.dailyHabits.$inferSelect)[];
  };
};

async function readSnapshot(): Promise<TrackingSnapshot> {
  const db = await getDb();
  const [measurements, dailyWeights] = await Promise.all([
    db.select().from(schema.measurements).orderBy(schema.measurements.date),
    db.select().from(schema.dailyWeights).orderBy(schema.dailyWeights.date),
  ]);
  let dailyHabits: TrackingSnapshot["tables"]["daily_habits"] = [];
  try {
    dailyHabits = await db.select().from(schema.dailyHabits).orderBy(schema.dailyHabits.date);
  } catch {
    // tabela ainda por criar nesta base: não há nada para copiar
  }
  return {
    exportedAt: new Date().toISOString(),
    tables: { measurements, daily_weights: dailyWeights, daily_habits: dailyHabits },
  };
}

/** Cópia dos registos (para descarregar antes de apagar). Só leitura. */
export async function exportTracking(): Promise<TrackingSnapshot> {
  await requireSession();
  return readSnapshot();
}

export type ResetResult = { ok: true; snapshot: TrackingSnapshot } | { ok: false; message: string };

/**
 * Apaga TODOS os registos de acompanhamento: medidas, pesagens diárias e os dias
 * de hábitos (água, sono, flexões). Não toca em metas, plano de treino, perfil
 * nem nas metas dos hábitos.
 * Só corre com a palavra de confirmação certa e devolve uma cópia do que apagou.
 */
export async function resetTracking(confirmation: string): Promise<ResetResult> {
  await requireSession();
  if (typeof confirmation !== "string" || confirmation.trim().toUpperCase() !== RESET_WORD) {
    return { ok: false, message: `Escreve ${RESET_WORD} para confirmar.` };
  }

  try {
    const snapshot = await readSnapshot();
    const db = await getDb();
    await db.delete(schema.measurements);
    await db.delete(schema.dailyWeights);
    if (snapshot.tables.daily_habits.length > 0) await db.delete(schema.dailyHabits);
    refresh();
    return { ok: true, snapshot };
  } catch (err) {
    console.error("[resetTracking]", err);
    return { ok: false, message: "Não foi possível apagar. Tenta de novo." };
  }
}
