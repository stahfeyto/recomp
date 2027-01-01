"use client";

import { Bar, CartesianGrid, Cell, ComposedChart, Line, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { formatHabit, type HabitDayRow } from "@/lib/habits";
import { ChartFrame } from "./chart-frame";
import { ChartTooltipBox } from "./chart-tooltip";
import { EndLabel } from "./end-label";
import { CHART, axisTick, chartMargin, timeTick } from "./theme";

/** Passo "redondo" para eixos grandes (flexões): 10, 20, 25, 50, 100… com cerca de 4 marcas. */
function niceStep(top: number): number {
  const raw = top / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / pow;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10) * pow;
}

type TP = { active?: boolean; label?: number; payload?: Array<{ payload: HabitDayRow }> };

/**
 * Um hábito por dia (água em litros, sono em horas, flexões): uma barra por dia e a média
 * de 7 dias em linha. Com `target` (a meta de água) desenha a linha da meta (a
 * tracejado; o valor vai na legenda da página) e pinta de verde os dias que a
 * cumpriram. Os dias sem registo ficam sem barra.
 */
export function HabitChart({
  rows,
  unit,
  target,
  dayLabel,
  height = 240,
  label,
}: {
  /** Um ponto por dia do período, com `value: null` nos dias sem registo. */
  rows: HabitDayRow[];
  /** "" para contagens sem unidade (flexões). */
  unit: "L" | "h" | "";
  target?: number;
  /** Nome da barra no tooltip, ex.: "Água", "Sono". */
  dayLabel: string;
  height?: number;
  /** Descrição para leitores de ecrã. */
  label: string;
}) {
  const fmt = (v: number) => (unit ? `${formatHabit(v)} ${unit}` : formatHabit(v));
  const lastAvg = rows.findLastIndex((r) => r.avg !== null);
  // Eixo com marcas certas: de 1 em 1 até 4, de 2 em 2 até 8, depois de 3 em 3 ou de 6 em 6.
  const top = Math.max(target ?? 0, ...rows.map((r) => r.value ?? 0), 1);
  const step = top <= 4 ? 1 : top <= 8 ? 2 : top <= 12 ? 3 : top <= 24 ? 6 : niceStep(top);
  const ticks = Array.from({ length: Math.ceil((top + 0.01) / step) + 1 }, (_, i) => i * step);

  return (
    <ChartFrame height={height} label={label}>
      {() => (
        <ComposedChart
          responsive
          style={{ width: "100%", height: "100%" }}
          data={rows}
          margin={{ ...chartMargin, right: 56 }}
          barCategoryGap="18%"
        >
          <CartesianGrid stroke={CHART.grid} vertical={false} />
          <XAxis
            dataKey="t"
            tickFormatter={timeTick}
            tick={axisTick}
            tickLine={false}
            axisLine={{ stroke: CHART.grid }}
            interval="preserveStartEnd"
            minTickGap={32}
          />
          <YAxis
            width={36}
            tick={axisTick}
            tickLine={false}
            axisLine={false}
            domain={[0, ticks.at(-1)!]}
            ticks={ticks}
            tickFormatter={(v: number) => formatHabit(v)}
          />
          {target !== undefined && (
            <ReferenceLine y={target} stroke={CHART.threshold} strokeWidth={1.5} strokeDasharray="5 4" />
          )}
          <Tooltip
            cursor={{ fill: "var(--chart-grid)" }}
            content={(p) => {
              const { active, label: t, payload } = p as unknown as TP;
              if (!active || !payload?.length || t === undefined) return null;
              const r = payload[0].payload;
              return (
                <ChartTooltipBox
                  time={t}
                  rows={[
                    {
                      key: "v",
                      label: dayLabel,
                      color:
                        target !== undefined && r.value !== null && r.value >= target ? CHART.second : CHART.primary,
                      value: r.value !== null ? fmt(r.value) : null,
                      key_shape: "dot" as const,
                    },
                    {
                      key: "avg",
                      label: r.count >= 4 ? "Média de 7 dias" : `Média (${r.count} ${r.count === 1 ? "dia" : "dias"})`,
                      color: "var(--ink)",
                      value: r.avg !== null ? fmt(r.avg) : null,
                    },
                  ]}
                />
              );
            }}
          />
          <Bar dataKey="value" name={dayLabel} radius={[5, 5, 2, 2]} maxBarSize={22} isAnimationActive={false}>
            {rows.map((r) => (
              <Cell
                key={r.t}
                fill={target !== undefined && r.value !== null && r.value >= target ? CHART.second : CHART.primary}
              />
            ))}
          </Bar>
          <Line
            type="monotone"
            dataKey="avg"
            name="Média de 7 dias"
            stroke="var(--ink)"
            strokeWidth={2}
            dot={false}
            connectNulls
            activeDot={{ r: 4, stroke: CHART.surface, strokeWidth: 2, fill: "var(--ink)" }}
            isAnimationActive={false}
            label={(props) => <EndLabel {...props} lastIndex={lastAvg} text={fmt} />}
          />
        </ComposedChart>
      )}
    </ChartFrame>
  );
}
