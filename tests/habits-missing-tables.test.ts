/**
 * Uma base onde a migração 0002 (água e sono) ainda não foi aplicada: o código
 * novo chega primeiro que as tabelas. Nada pode partir: as páginas abrem sem a
 * secção de hábitos e o "apagar todas as medidas" continua a funcionar.
 */
import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { DEFAULT_PUSHUPS_GOAL, DEFAULT_WATER_GOAL_L, RESET_WORD } from "@/lib/habits";

vi.mock("@/lib/session", () => ({ requireSession: async () => ({ sub: "teste" }) }));
vi.mock("next/cache", () => ({ refresh: () => {} }));

type Db = Awaited<ReturnType<typeof import("@/db").getDb>>;
let db: Db;
let schema: typeof import("@/db").schema;

beforeAll(async () => {
  process.env.DATABASE_URL = "pglite:memory://";
  const dbModule = await import("@/db");
  db = await dbModule.getDb();
  schema = dbModule.schema;
  // Só as duas primeiras migrações, como numa base por atualizar.
  for (const file of ["0000_init.sql", "0001_checkin_weeks.sql"]) {
    for (const statement of readFileSync(`drizzle/${file}`, "utf8").split("--> statement-breakpoint")) {
      if (statement.trim()) await db.execute(sql.raw(statement));
    }
  }
  await db.insert(schema.measurements).values({ date: "2026-12-30", waistCm: 83.8 });
  await db.insert(schema.dailyWeights).values({ date: "2026-12-30", weightKg: 65.2 });
});

describe("sem as tabelas de hábitos", () => {
  it("a leitura devolve 'indisponível' em vez de lançar", async () => {
    const { readHabitsToday } = await import("@/lib/data/habits");
    expect(await readHabitsToday("2026-12-31")).toEqual({
      available: false,
      today: "2026-12-31",
      waterL: null,
      sleepH: null,
      pushups: null,
      waterGoalL: DEFAULT_WATER_GOAL_L,
      pushupsGoal: DEFAULT_PUSHUPS_GOAL,
    });
  });

  it("gravar devolve um erro tratado, sem lançar", async () => {
    const { saveHabit, savePushupsGoal, saveWaterGoal } = await import("@/app/(app)/registar/habit-actions");
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
    expect((await saveHabit("water", yesterday, 1)).ok).toBe(false);
    expect((await saveWaterGoal(3)).ok).toBe(false);
    expect((await savePushupsGoal(60)).ok).toBe(false);
    expect((await saveHabit("pushups", yesterday, 20)).ok).toBe(false);
  });

  it("a contagem e o 'apagar todas as medidas' funcionam na mesma", async () => {
    const { getTrackingCounts } = await import("@/lib/data/habits");
    const { exportTracking, resetTracking } = await import("@/app/(app)/medidas/reset-actions");

    expect(await getTrackingCounts()).toEqual({ measurements: 1, dailyWeights: 1, habitDays: 0 });
    expect((await exportTracking()).tables.daily_habits).toEqual([]);

    const res = await resetTracking(RESET_WORD);
    expect(res.ok).toBe(true);
    expect(await getTrackingCounts()).toEqual({ measurements: 0, dailyWeights: 0, habitDays: 0 });
  });
});

/**
 * A meio caminho: a migração 0002 (água e sono) está aplicada mas a 0003
 * (flexões) ainda não. A secção de hábitos fica escondida até as colunas
 * existirem, em vez de partir a página.
 */
describe("com as tabelas de hábitos mas sem as colunas das flexões", () => {
  it("a leitura devolve 'indisponível' e gravar devolve um erro tratado", async () => {
    for (const statement of readFileSync("drizzle/0002_habits.sql", "utf8").split("--> statement-breakpoint")) {
      if (statement.trim()) await db.execute(sql.raw(statement));
    }
    const { readHabitsToday } = await import("@/lib/data/habits");
    const { saveHabit } = await import("@/app/(app)/registar/habit-actions");
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);

    expect((await readHabitsToday("2026-12-31")).available).toBe(false);
    expect((await saveHabit("pushups", yesterday, 20)).ok).toBe(false);
  });

  it("depois da migração 0003 fica tudo disponível", async () => {
    for (const statement of readFileSync("drizzle/0003_pushups.sql", "utf8").split("--> statement-breakpoint")) {
      if (statement.trim()) await db.execute(sql.raw(statement));
    }
    const { readHabitsToday } = await import("@/lib/data/habits");
    const { saveHabit } = await import("@/app/(app)/registar/habit-actions");
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);

    expect(await saveHabit("pushups", yesterday, 20)).toEqual({ ok: true });
    expect(await readHabitsToday(yesterday)).toMatchObject({ available: true, pushups: 20, pushupsGoal: 50 });
  });
});
