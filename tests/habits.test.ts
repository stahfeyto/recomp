/**
 * Água, sono e "apagar todas as medidas".
 * As ações correm contra um Postgres em memória (PGlite) com as migrações
 * aplicadas; só a sessão e o `refresh` do Next são simulados.
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_PUSHUPS_GOAL,
  DEFAULT_WATER_GOAL_L,
  RESET_WORD,
  checkHabitValue,
  formatHabit,
  parseHabitValue,
  parseWaterGoal,
  stepHabit,
  goalProgress,
  parsePushupsGoal,
} from "@/lib/habits";

let signedIn = true;

vi.mock("@/lib/session", () => ({
  requireSession: async () => {
    if (!signedIn) throw new Error("NEXT_REDIRECT /login");
    return { sub: "teste" };
  },
}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("@/lib/dates", async (original) => ({
  ...(await original<typeof import("@/lib/dates")>()),
  todayISO: () => "2026-12-31",
}));

type Db = Awaited<ReturnType<typeof import("@/db").getDb>>;
let db: Db;
let schema: typeof import("@/db").schema;
let habitActions: typeof import("@/app/(app)/registar/habit-actions");
let resetActions: typeof import("@/app/(app)/medidas/reset-actions");
let habitsData: typeof import("@/lib/data/habits");

beforeAll(async () => {
  process.env.DATABASE_URL = "pglite:memory://";
  const dbModule = await import("@/db");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  db = await dbModule.getDb();
  schema = dbModule.schema;
  await migrate(db as unknown as Parameters<typeof migrate>[0], { migrationsFolder: "drizzle" });
  habitActions = await import("@/app/(app)/registar/habit-actions");
  resetActions = await import("@/app/(app)/medidas/reset-actions");
  habitsData = await import("@/lib/data/habits");
});

beforeEach(async () => {
  signedIn = true;
  await db.delete(schema.measurements);
  await db.delete(schema.dailyWeights);
  await db.delete(schema.dailyHabits);
  await db.delete(schema.habitSettings);
  await db.delete(schema.nutritionGoals);
});

describe("leitura dos valores", () => {
  it("aceita vírgula ou ponto e arredonda a duas casas", () => {
    expect(parseHabitValue("water", "1,75")).toEqual({ ok: true, value: 1.75 });
    expect(parseHabitValue("sleep", "7.5")).toEqual({ ok: true, value: 7.5 });
    expect(parseHabitValue("water", " 2 ")).toEqual({ ok: true, value: 2 });
  });

  it("vazio apaga o valor do dia", () => {
    expect(parseHabitValue("water", "")).toEqual({ ok: true, value: null });
    expect(parseHabitValue("sleep", "   ")).toEqual({ ok: true, value: null });
  });

  it("recusa texto e valores fora dos limites", () => {
    expect(parseHabitValue("water", "muita").ok).toBe(false);
    expect(parseHabitValue("water", "16").ok).toBe(false);
    expect(parseHabitValue("water", "-1").ok).toBe(false);
    expect(parseHabitValue("sleep", "25").ok).toBe(false);
    expect(parseHabitValue("sleep", "24")).toEqual({ ok: true, value: 24 });
  });

  it("valida o que chega ao servidor", () => {
    expect(checkHabitValue("water", 1.5)).toEqual({ ok: true, value: 1.5 });
    expect(checkHabitValue("water", null)).toEqual({ ok: true, value: null });
    expect(checkHabitValue("water", Number.NaN).ok).toBe(false);
    expect(checkHabitValue("water", "2").ok).toBe(false);
    expect(checkHabitValue("sleep", 30).ok).toBe(false);
  });

  it("meta de água entre 0,5 e 10 L", () => {
    expect(parseWaterGoal("3")).toEqual({ ok: true, value: 3 });
    expect(parseWaterGoal("2,75")).toEqual({ ok: true, value: 2.75 });
    expect(parseWaterGoal("0,2").ok).toBe(false);
    expect(parseWaterGoal("11").ok).toBe(false);
    expect(parseWaterGoal("").ok).toBe(false);
  });

  it("os passos não acumulam erros de vírgula nem saem dos limites", () => {
    let v: number | null = null;
    for (let i = 0; i < 7; i++) v = stepHabit("water", v, 0.25);
    expect(v).toBe(1.75);
    expect(stepHabit("water", 0, -0.25)).toBe(0);
    expect(stepHabit("water", 14.9, 1)).toBe(15);
    expect(stepHabit("sleep", 7, 0.5)).toBe(7.5);
  });

  it("progresso face à meta entre 0 e 1", () => {
    expect(goalProgress(null, 3)).toBe(0);
    expect(goalProgress(1.5, 3)).toBe(0.5);
    expect(goalProgress(4, 3)).toBe(1);
    expect(goalProgress(1, 0)).toBe(0);
    expect(goalProgress(30, 50)).toBe(0.6);
  });

  it("flexões: só números inteiros, entre 0 e 2000", () => {
    expect(parseHabitValue("pushups", "35")).toEqual({ ok: true, value: 35 });
    expect(parseHabitValue("pushups", "")).toEqual({ ok: true, value: null });
    expect(parseHabitValue("pushups", "12,5").ok).toBe(false);
    expect(parseHabitValue("pushups", "-5").ok).toBe(false);
    expect(parseHabitValue("pushups", "2001").ok).toBe(false);
    expect(checkHabitValue("pushups", 50)).toEqual({ ok: true, value: 50 });
    expect(checkHabitValue("pushups", 10.5).ok).toBe(false);
    expect(stepHabit("pushups", null, 5)).toBe(5);
    expect(stepHabit("pushups", 45, 10)).toBe(55);
    expect(stepHabit("pushups", 3, -5)).toBe(0);
  });

  it("meta de flexões: inteiro entre 1 e 1000", () => {
    expect(parsePushupsGoal("50")).toEqual({ ok: true, value: 50 });
    expect(parsePushupsGoal("0").ok).toBe(false);
    expect(parsePushupsGoal("50,5").ok).toBe(false);
    expect(parsePushupsGoal("5000").ok).toBe(false);
    expect(parsePushupsGoal("").ok).toBe(false);
  });

  it("formata à portuguesa sem zeros a mais", () => {
    expect(formatHabit(1.75)).toBe("1,75");
    expect(formatHabit(7.5)).toBe("7,5");
    expect(formatHabit(2)).toBe("2");
  });
});

describe("gravar água e sono", () => {
  it("água e sono do mesmo dia ficam na mesma linha, sem se apagarem um ao outro", async () => {
    expect(await habitActions.saveHabit("water", "2026-12-31", 1.5)).toEqual({ ok: true });
    expect(await habitActions.saveHabit("sleep", "2026-12-31", 7.5)).toEqual({ ok: true });
    expect(await habitActions.saveHabit("water", "2026-12-31", 2.25)).toEqual({ ok: true });

    const rows = await db.select().from(schema.dailyHabits);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ date: "2026-12-31", waterL: 2.25, sleepH: 7.5 });
  });

  it("as flexões ficam na mesma linha do dia, sem tocar na água nem no sono", async () => {
    await habitActions.saveHabit("water", "2026-12-31", 2);
    await habitActions.saveHabit("sleep", "2026-12-31", 7);
    expect(await habitActions.saveHabit("pushups", "2026-12-31", 20)).toEqual({ ok: true });
    expect(await habitActions.saveHabit("pushups", "2026-12-31", 50)).toEqual({ ok: true });
    const rows = await db.select().from(schema.dailyHabits);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ waterL: 2, sleepH: 7, pushups: 50 });

    expect((await habitActions.saveHabit("pushups", "2026-12-31", 12.5)).ok).toBe(false);
    expect((await habitActions.saveHabit("pushups", "2026-12-31", 99999)).ok).toBe(false);
    expect((await habitActions.saveHabit("outro" as never, "2026-12-31", 1)).ok).toBe(false);
    expect((await db.select().from(schema.dailyHabits))[0].pushups).toBe(50);
  });

  it("a meta de flexões começa em 50 e pode ser mudada sem mexer na de água", async () => {
    expect(DEFAULT_PUSHUPS_GOAL).toBe(50);
    expect((await habitsData.getHabitsToday()).pushupsGoal).toBe(50);

    // sem linha de definições: nasce com a meta de água por omissão
    expect(await habitActions.savePushupsGoal(60)).toEqual({ ok: true });
    expect(await habitsData.getHabitsToday()).toMatchObject({ pushupsGoal: 60, waterGoalL: DEFAULT_WATER_GOAL_L });

    await habitActions.saveWaterGoal(3);
    await habitActions.savePushupsGoal(80);
    expect(await habitsData.getHabitsToday()).toMatchObject({ pushupsGoal: 80, waterGoalL: 3 });
    expect(await db.select().from(schema.habitSettings)).toHaveLength(1);

    expect((await habitActions.savePushupsGoal(0)).ok).toBe(false);
    expect((await habitActions.savePushupsGoal(12.5)).ok).toBe(false);
    expect((await habitsData.getHabitsToday()).pushupsGoal).toBe(80);
  });

  it("null apaga só esse valor", async () => {
    await habitActions.saveHabit("water", "2026-12-31", 2);
    await habitActions.saveHabit("sleep", "2026-12-31", 8);
    await habitActions.saveHabit("water", "2026-12-31", null);
    const [row] = await db.select().from(schema.dailyHabits);
    expect(row).toMatchObject({ waterL: null, sleepH: 8 });
  });

  it("recusa valores fora dos limites, datas inválidas e datas futuras", async () => {
    expect((await habitActions.saveHabit("water", "2026-12-31", 99)).ok).toBe(false);
    expect((await habitActions.saveHabit("sleep", "2026-12-31", -1)).ok).toBe(false);
    expect((await habitActions.saveHabit("water", "31/12/2026", 1)).ok).toBe(false);
    expect((await habitActions.saveHabit("water", "2027-01-01", 1)).ok).toBe(false);
    expect(await db.select().from(schema.dailyHabits)).toHaveLength(0);
  });

  it("a meta de água começa no valor por omissão e pode ser mudada", async () => {
    expect((await habitsData.getHabitsToday()).waterGoalL).toBe(DEFAULT_WATER_GOAL_L);

    expect(await habitActions.saveWaterGoal(3)).toEqual({ ok: true });
    expect(await habitActions.saveWaterGoal(3.5)).toEqual({ ok: true });
    expect(await db.select().from(schema.habitSettings)).toHaveLength(1);

    await habitActions.saveHabit("water", "2026-12-31", 1.25);
    expect(await habitsData.getHabitsToday()).toMatchObject({
      available: true,
      today: "2026-12-31",
      waterL: 1.25,
      sleepH: null,
      pushups: null,
      waterGoalL: 3.5,
      pushupsGoal: 50,
    });

    expect((await habitActions.saveWaterGoal(0.1)).ok).toBe(false);
    expect((await habitActions.saveWaterGoal(50)).ok).toBe(false);
    expect((await habitsData.getHabitsToday()).waterGoalL).toBe(3.5);
  });

  it("sem sessão não grava nada", async () => {
    signedIn = false;
    await expect(habitActions.saveHabit("water", "2026-12-31", 1)).rejects.toThrow();
    await expect(habitActions.saveWaterGoal(3)).rejects.toThrow();
    await expect(habitActions.savePushupsGoal(60)).rejects.toThrow();
    expect(await db.select().from(schema.dailyHabits)).toHaveLength(0);
  });
});

describe("apagar todas as medidas", () => {
  async function fill() {
    await db.insert(schema.measurements).values([
      { date: "2026-12-29", waistCm: 84, armRightCm: 35.5 },
      { date: "2026-12-30", waistCm: 83.8 },
    ]);
    await db.insert(schema.dailyWeights).values([
      { date: "2026-12-29", weightKg: 65.4 },
      { date: "2026-12-30", weightKg: 65.2 },
      { date: "2026-12-31", weightKg: 65.1 },
    ]);
    await db.insert(schema.dailyHabits).values({ date: "2026-12-31", waterL: 2, sleepH: 7, pushups: 40 });
    await db.insert(schema.habitSettings).values({ id: 1, waterGoalL: 3, pushupsGoal: 60 });
    await db.insert(schema.nutritionGoals).values({
      effectiveFrom: "2026-11-08",
      calories: 2200,
      proteinG: 160,
      carbsG: 250,
      fatG: 62,
      label: "Recomposição",
    });
  }

  it("conta o que existe", async () => {
    await fill();
    expect(await habitsData.getTrackingCounts()).toEqual({ measurements: 2, dailyWeights: 3, habitDays: 1 });
  });

  it("sem a palavra certa não apaga nada", async () => {
    await fill();
    for (const word of ["", "apagar tudo", "SIM", "DELETE"]) {
      const res = await resetActions.resetTracking(word);
      expect(res.ok).toBe(false);
    }
    expect(await habitsData.getTrackingCounts()).toEqual({ measurements: 2, dailyWeights: 3, habitDays: 1 });
  });

  it("com a palavra certa apaga medidas, pesagens e hábitos, e devolve a cópia", async () => {
    await fill();
    const res = await resetActions.resetTracking(` ${RESET_WORD.toLowerCase()} `);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.snapshot.tables.measurements).toHaveLength(2);
    expect(res.snapshot.tables.daily_weights).toHaveLength(3);
    expect(res.snapshot.tables.daily_habits).toHaveLength(1);
    expect(res.snapshot.tables.daily_habits[0]).toMatchObject({ waterL: 2, sleepH: 7, pushups: 40 });
    expect(res.snapshot.tables.measurements[0]).toMatchObject({ date: "2026-12-29", waistCm: 84 });

    expect(await habitsData.getTrackingCounts()).toEqual({ measurements: 0, dailyWeights: 0, habitDays: 0 });
  });

  it("não toca nas metas nem na meta de água", async () => {
    await fill();
    await resetActions.resetTracking(RESET_WORD);
    expect(await db.select().from(schema.nutritionGoals)).toHaveLength(1);
    const [settings] = await db.select().from(schema.habitSettings);
    expect(settings.waterGoalL).toBe(3);
    expect(settings.pushupsGoal).toBe(60);
  });

  it("a exportação é só leitura", async () => {
    await fill();
    const snapshot = await resetActions.exportTracking();
    expect(snapshot.tables.daily_weights).toHaveLength(3);
    expect(await habitsData.getTrackingCounts()).toEqual({ measurements: 2, dailyWeights: 3, habitDays: 1 });
  });

  it("sem sessão não apaga nem exporta", async () => {
    await fill();
    signedIn = false;
    await expect(resetActions.resetTracking(RESET_WORD)).rejects.toThrow();
    await expect(resetActions.exportTracking()).rejects.toThrow();
    signedIn = true;
    expect(await habitsData.getTrackingCounts()).toEqual({ measurements: 2, dailyWeights: 3, habitDays: 1 });
  });
});

describe("linhas por dia para os gráficos", () => {
  // A importação é feita aqui para o ficheiro continuar a simular só o que precisa.
  it("uma linha por dia do período, com null nos dias sem registo", async () => {
    const { habitDayRows } = await import("@/lib/habits");
    const rows = habitDayRows(
      [
        { date: "2026-12-27", value: 2 },
        { date: "2026-12-29", value: 3 },
        { date: "2026-12-31", value: 2.5 },
      ],
      "2026-12-26",
      "2026-12-31",
    );
    expect(rows).toHaveLength(6);
    expect(rows.map((r) => r.value)).toEqual([null, 2, null, 3, null, 2.5]);
    expect(rows[0]).toMatchObject({ value: null, avg: null, count: 0 });
    // média de 7 dias: só os dias com registo dentro da janela
    expect(rows[1]).toMatchObject({ avg: 2, count: 1 });
    expect(rows[3]).toMatchObject({ avg: 2.5, count: 2 });
    expect(rows[5]).toMatchObject({ avg: 2.5, count: 3 });
    // um dia de diferença entre linhas seguidas
    expect(rows[1].t - rows[0].t).toBe(864e5);
  });

  it("a média conta com os dias antes do período", async () => {
    const { habitDayRows } = await import("@/lib/habits");
    const rows = habitDayRows(
      [
        { date: "2026-12-28", value: 1 },
        { date: "2026-12-31", value: 3 },
      ],
      "2026-12-31",
      "2026-12-31",
    );
    expect(rows).toEqual([expect.objectContaining({ value: 3, avg: 2, count: 2 })]);
  });

  it("sem registos devolve os dias todos vazios; períodos enormes ficam limitados", async () => {
    const { habitDayRows, HABIT_CHART_MAX_DAYS } = await import("@/lib/habits");
    expect(habitDayRows([], "2026-12-30", "2026-12-31").every((r) => r.value === null)).toBe(true);
    const long = habitDayRows([{ date: "2020-01-01", value: 2 }], "2020-01-01", "2026-12-31");
    expect(long).toHaveLength(HABIT_CHART_MAX_DAYS);
    expect(long.at(-1)!.t).toBe(Date.parse("2026-12-31T00:00:00Z"));
  });
});
