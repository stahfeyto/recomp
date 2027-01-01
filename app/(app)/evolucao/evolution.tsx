"use client";

import { ArrowRight } from "lucide-react";
import { useMemo, useState } from "react";
import type { DailyAverageRow } from "@/components/charts/daily-average-chart";
import { DailyAverageChart, HabitChart, MeasureChart, RatioChart, WaistArmChart } from "@/components/charts/lazy";
import type { MeasurePoint } from "@/components/charts/measure-chart";
import type { RatioRow } from "@/components/charts/ratio-chart";
import { ButtonLink } from "@/components/ui/button";
import { CHART } from "@/components/charts/theme";
import type { GoalMark, WaistArmRow } from "@/components/charts/waist-arm-chart";
import { SHOULDER_WAIST_IDEAL, isoToTime, periodStart } from "@/lib/calculations";
import type { EvolutionData } from "@/lib/data/evolution";
import { formatDate, formatSigned } from "@/lib/format";
import { formatHabit, habitDayRows } from "@/lib/habits";
import { MEASURES } from "@/lib/measures";
import {
  armAverage,
  lastAt,
  movingAverage,
  ratio,
  round1,
  seriesOf,
  weightSeries,
  windowStat,
  type Point,
} from "@/lib/metrics";
import { formatDecimal } from "@/lib/number";
import { Comparator } from "./comparator";

const PERIODS = [
  { id: "4s", label: "4 semanas", days: 28 },
  { id: "3m", label: "3 meses", days: 91 },
  { id: "6m", label: "6 meses", days: 182 },
  { id: "all", label: "Tudo", days: null },
] as const;

type PeriodId = (typeof PERIODS)[number]["id"];

/** Medidas com gráfico próprio (peso e cintura) ficam fora dos mini-gráficos. */
const DAILY_KEYS = new Set(["weightKg", "waistCm"]);

/** Pontos + média de 7 dias, calculada sobre a série inteira (inclui dias antes do período). */
function dailyRows(points: Point[], inRange: (d: string) => boolean): DailyAverageRow[] {
  return movingAverage(points)
    .map((ma, i) => ({ t: isoToTime(ma.date), value: points[i].value, avg: ma.value, count: ma.count, date: ma.date }))
    .filter((r) => inRange(r.date))
    .map(({ date: _d, ...r }) => r);
}

export function Evolution({ data }: { data: EvolutionData }) {
  const [period, setPeriod] = useState<PeriodId>("3m");
  const days = PERIODS.find((p) => p.id === period)!.days;

  const view = useMemo(() => {
    const from = periodStart(data.today, days);
    const inRange = (d: string) => (!from || d >= from) && d <= data.today;

    const waistPts = seriesOf(data.measurements, (r) => r.waistCm);
    const weightPts = weightSeries(data.weights, data.measurements);
    const armPts = seriesOf(data.measurements, armAverage);

    // Água e sono (um valor por dia; null se a base ainda não tiver essas tabelas).
    const habitDays = data.habits?.days ?? [];
    const habitPts = (key: "waterL" | "sleepH" | "pushups"): Point[] =>
      habitDays.flatMap((r) => (typeof r[key] === "number" ? [{ date: r.date, value: r[key] }] : []));
    const waterPts = habitPts("waterL");
    const sleepPts = habitPts("sleepH");
    const pushupPts = habitPts("pushups");

    const allDates = [...waistPts, ...weightPts, ...armPts, ...waterPts, ...sleepPts, ...pushupPts]
      .map((p) => p.date)
      .filter(inRange)
      .sort();
    const start = from ?? allDates[0] ?? data.today;
    const domain: [number, number] = [isoToTime(start), isoToTime(data.today)];

    const waistRows = dailyRows(waistPts, inRange);
    const weightRows = dailyRows(weightPts, inRange);

    // Cintura vs braço: a cintura em média de 7 dias, o braço nos registos semanais;
    // variação desde o primeiro valor do período.
    const waistMA = new Map(movingAverage(waistPts).map((p) => [p.date, p.value]));
    const armByDate = new Map(armPts.map((p) => [p.date, p.value]));
    const waArDates = [...new Set([...waistPts, ...armPts].map((p) => p.date))].filter(inRange).sort();
    const waistBase = waArDates.map((d) => waistMA.get(d)).find((v) => v !== undefined) ?? null;
    const armBase = waArDates.map((d) => armByDate.get(d)).find((v) => v !== undefined) ?? null;
    const waistArm: WaistArmRow[] = [];
    {
      let lastWaist: WaistArmRow["waistLast"] = null;
      let lastArm: WaistArmRow["armLast"] = null;
      for (const date of waArDates) {
        const w = waistMA.get(date) ?? null;
        const a = armByDate.get(date) ?? null;
        const waistD = w !== null && waistBase !== null ? round1(w - waistBase) : null;
        const armD = a !== null && armBase !== null ? round1(a - armBase) : null;
        waistArm.push({ t: isoToTime(date), waist: w, arm: a, waistD, armD, waistLast: lastWaist, armLast: lastArm });
        if (waistD !== null) lastWaist = { d: waistD, value: w!, date };
        if (armD !== null) lastArm = { d: armD, value: a!, date };
      }
    }

    // Ombros/cintura: ombros (último registo) sobre a média de 7 dias da cintura.
    const shoulderPts = seriesOf(data.measurements, (r) => r.shouldersCm);
    const ratios: RatioRow[] = waArDates
      .map((date) => {
        const s = lastAt(shoulderPts, date);
        const w = windowStat(waistPts, date);
        return s && w ? { t: isoToTime(date), ratio: ratio(s.value, w.value) } : null;
      })
      .filter((r): r is RatioRow => r !== null);

    // Mini-gráficos das medidas semanais
    const perMeasure = MEASURES.filter((def) => !DAILY_KEYS.has(def.key))
      .map((def) => ({
        def,
        points: seriesOf(data.measurements, (r) => r[def.key])
          .filter((p) => inRange(p.date))
          .map((p) => ({ t: isoToTime(p.date), value: p.value })) as MeasurePoint[],
      }))
      .filter((s) => s.points.length > 0);

    const goals: GoalMark[] = data.goals
      .filter((g) => inRange(g.date))
      .map((g) => ({ t: isoToTime(g.date), label: g.label }));

    // Uma linha por dia do período; a média do período só conta os dias com registo.
    // O eixo começa no primeiro registo do período (ou duas semanas atrás, se for
    // mais recente), para as barras não ficarem encostadas a um canto.
    const habit = (pts: Point[]) => {
      const inPeriod = pts.filter((p) => inRange(p.date));
      const first = inPeriod[0]?.date ?? data.today;
      const twoWeeks = periodStart(data.today, 13)!;
      const begin = [first < twoWeeks ? first : twoWeeks, start].sort().at(-1)!;
      return {
        rows: habitDayRows(pts, begin, data.today),
        days: inPeriod.length,
        mean: inPeriod.length ? inPeriod.reduce((sum, p) => sum + p.value, 0) / inPeriod.length : null,
      };
    };

    return {
      domain,
      waistArm,
      waistRows,
      weightRows,
      ratios,
      perMeasure,
      goals,
      start,
      water: habit(waterPts),
      sleep: habit(sleepPts),
      pushups: habit(pushupPts),
      hasAny: allDates.length > 0,
    };
  }, [data, days]);

  const lastWA = view.waistArm.at(-1);

  // Sem nenhum registo (app acabada de começar ou reiniciada): um só convite, em vez de
  // uma página de gráficos vazios.
  if (data.measurements.length === 0 && data.weights.length === 0 && (data.habits?.days.length ?? 0) === 0) {
    return (
      <div className="card evo-start">
        <p className="evo-start__text">Os gráficos aparecem aqui assim que houver registos.</p>
        <ButtonLink href="/registar" variant="action">
          Registar hoje <ArrowRight />
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="evo">
      <div className="evo-filters" role="group" aria-label="Período dos gráficos">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            className="evo-filters__btn"
            aria-pressed={period === p.id}
            onClick={() => setPeriod(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Cintura vs braço */}
      <section className="evo-section">
        <header className="section-head section-head--row">
          <h2>Cintura vs braço</h2>
          <Legend
            items={[
              { label: "Cintura (média 7 dias)", color: CHART.primary },
              { label: "Braço (média D/E)", color: CHART.second },
            ]}
          />
        </header>
        {view.waistArm.length >= 2 ? (
          <>
            <WaistArmChart rows={view.waistArm} goals={view.goals} domain={view.domain} />
            {lastWA && (
              <p className="sr-only">
                Cintura {lastWA.waistD !== null ? formatSigned(lastWA.waistD) : "sem dados"} cm, braço{" "}
                {lastWA.armD !== null ? formatSigned(lastWA.armD) : "sem dados"} cm no fim do período.
              </p>
            )}
            <details className="evo-table">
              <summary>Ver dados em tabela</summary>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Data</th>
                    <th scope="col">Cintura (7 dias)</th>
                    <th scope="col">Variação</th>
                    <th scope="col">Braço</th>
                    <th scope="col">Variação</th>
                  </tr>
                </thead>
                <tbody>
                  {view.waistArm.map((r) => (
                    <tr key={r.t}>
                      <th scope="row">{formatDate(new Date(r.t).toISOString().slice(0, 10))}</th>
                      <td>{r.waist !== null ? `${formatDecimal(r.waist)} cm` : "—"}</td>
                      <td>{r.waistD !== null ? formatSigned(r.waistD) : "—"}</td>
                      <td>{r.arm !== null ? `${formatDecimal(r.arm)} cm` : "—"}</td>
                      <td>{r.armD !== null ? formatSigned(r.armD) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        ) : (
          <EmptyChart />
        )}
      </section>

      <div className="evo-pair">
        {/* Cintura diária */}
        <section className="evo-section">
          <header className="section-head section-head--row">
            <h2>Cintura</h2>
            <Legend
              items={[
                { label: "Média 7 dias", color: CHART.primary },
                { label: "Medição", color: CHART.dot, shape: "dot" },
              ]}
            />
          </header>
          {view.waistRows.length >= 2 ? (
            <DailyAverageChart
              rows={view.waistRows}
              goals={view.goals}
              domain={view.domain}
              unit="cm"
              pointLabel="Medição"
              label="Cintura: medições diárias e média de 7 dias."
            />
          ) : (
            <EmptyChart />
          )}
        </section>

        {/* Peso */}
        <section className="evo-section">
          <header className="section-head section-head--row">
            <h2>Peso</h2>
            <Legend
              items={[
                { label: "Média 7 dias", color: CHART.primary },
                { label: "Pesagem", color: CHART.dot, shape: "dot" },
              ]}
            />
          </header>
          {view.weightRows.length >= 2 ? (
            <DailyAverageChart
              rows={view.weightRows}
              goals={view.goals}
              domain={view.domain}
              unit="kg"
              pointLabel="Pesagem"
              label="Peso: pesagens diárias e média de 7 dias."
            />
          ) : (
            <EmptyChart />
          )}
        </section>
      </div>

      {/* Água e sono */}
      {data.habits && (
        <div className="evo-pair">
          <section className="evo-section">
            <header className="section-head section-head--row">
              <h2>Água</h2>
              <Legend
                items={[
                  { label: "Meta cumprida", color: CHART.second, shape: "dot" },
                  { label: "Média 7 dias", color: "var(--ink)" },
                  { label: `Meta ${formatHabit(data.habits.waterGoalL)} L`, color: CHART.threshold, shape: "dash" },
                ]}
              />
            </header>
            {view.water.days > 0 ? (
              <>
                <p className="evo-stat">
                  <span className="figure evo-stat__value">
                    {formatHabit(Math.round(view.water.mean! * 100) / 100)}
                    <span className="figure__unit">L / dia</span>
                  </span>
                  <span className="chip num">
                    {view.water.days} {view.water.days === 1 ? "dia" : "dias"}
                  </span>
                </p>
                <HabitChart
                  rows={view.water.rows}
                  unit="L"
                  target={data.habits.waterGoalL}
                  dayLabel="Água"
                  label="Água bebida por dia, com a média de 7 dias e a meta."
                />
              </>
            ) : (
              <EmptyChart />
            )}
          </section>

          <section className="evo-section">
            <header className="section-head section-head--row">
              <h2>Sono</h2>
              <Legend
                items={[
                  { label: "Por noite", color: CHART.primary, shape: "dot" },
                  { label: "Média 7 dias", color: "var(--ink)" },
                ]}
              />
            </header>
            {view.sleep.days > 0 ? (
              <>
                <p className="evo-stat">
                  <span className="figure evo-stat__value">
                    {formatHabit(Math.round(view.sleep.mean! * 100) / 100)}
                    <span className="figure__unit">h / noite</span>
                  </span>
                  <span className="chip num">
                    {view.sleep.days} {view.sleep.days === 1 ? "noite" : "noites"}
                  </span>
                </p>
                <HabitChart rows={view.sleep.rows} unit="h" dayLabel="Sono" label="Horas dormidas por noite, com a média de 7 dias." />
              </>
            ) : (
              <EmptyChart />
            )}
          </section>
        </div>
      )}

      {/* Flexões */}
      {data.habits && (
        <section className="evo-section">
          <header className="section-head section-head--row">
            <h2>Flexões</h2>
            <Legend
              items={[
                { label: "Meta cumprida", color: CHART.second, shape: "dot" },
                { label: "Média 7 dias", color: "var(--ink)" },
                { label: `Meta ${formatHabit(data.habits.pushupsGoal)}`, color: CHART.threshold, shape: "dash" },
              ]}
            />
          </header>
          {view.pushups.days > 0 ? (
            <>
              <p className="evo-stat">
                <span className="figure evo-stat__value">
                  {formatHabit(Math.round(view.pushups.mean!))}
                  <span className="figure__unit">/ dia</span>
                </span>
                <span className="chip num">
                  {view.pushups.days} {view.pushups.days === 1 ? "dia" : "dias"}
                </span>
              </p>
              <HabitChart
                rows={view.pushups.rows}
                unit=""
                target={data.habits.pushupsGoal}
                dayLabel="Flexões"
                label="Flexões feitas por dia, com a média de 7 dias e a meta."
              />
            </>
          ) : (
            <EmptyChart />
          )}
        </section>
      )}

      {/* Proporção */}
      <section className="evo-section">
        <header className="section-head section-head--row">
          <h2>Ombros / cintura</h2>
        </header>
        {view.ratios.length >= 2 ? (
          <RatioChart rows={view.ratios} domain={view.domain} ideal={SHOULDER_WAIST_IDEAL} />
        ) : (
          <EmptyChart />
        )}
      </section>

      {/* Medidas semanais */}
      {view.perMeasure.length > 0 && (
      <section aria-labelledby="medidas-h" className="evo-group">
        <header className="section-head">
          <h2 id="medidas-h">Medidas semanais</h2>
        </header>
        <div className="evo-grid">
          {view.perMeasure.map(({ def, points }) => {
            const last = points.at(-1)!;
            const first = points[0];
            return (
              <div key={def.key} className="evo-mini">
                <div className="evo-mini__head">
                  <h3 className="stat-label">{def.label.replace(/ \(.*\)$/, "")}</h3>
                  {points.length > 1 && <span className="chip num">{formatSigned(last.value - first.value)}</span>}
                </div>
                <p className="figure evo-mini__value">
                  {formatDecimal(last.value)}
                  <span className="figure__unit">{def.unit}</span>
                </p>
                {points.length >= 2 && (
                  <MeasureChart id={def.key} label={def.label} unit={def.unit} points={points} domain={view.domain} />
                )}
              </div>
            );
          })}
        </div>
      </section>
      )}

      <Comparator measurements={data.measurements} weights={data.weights} heightCm={data.heightCm} today={data.today} />
    </div>
  );
}

function Legend({ items }: { items: { label: string; color: string; shape?: "line" | "dot" | "dash" }[] }) {
  return (
    <ul className="evo-legend">
      {items.map((i) => (
        <li key={i.label}>
          <span
            className={i.shape === "dot" ? "evo-legend__dot" : i.shape === "dash" ? "evo-legend__dash" : "evo-legend__line"}
            style={i.shape === "dash" ? { color: i.color } : { background: i.color }}
            aria-hidden="true"
          />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

function EmptyChart() {
  return (
    <p className="evo-empty">Ainda sem dados neste período.</p>
  );
}
