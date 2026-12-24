import { ArrowRight, Sparkles } from "lucide-react";
import { DeltaBadge } from "@/components/ui/delta-badge";
import { formatDayMonth, formatSigned } from "@/lib/format";
import { RELIABILITY_LABEL, TREND_LABEL, toneOf } from "@/lib/metrics";
import { formatDecimal } from "@/lib/number";
import { applyAdjustment, type Recommendation } from "@/lib/recomp-rules";
import { ApplyButton } from "./apply-button";
import { AtypicalToggle } from "./atypical-toggle";

const TONE: Record<Recommendation["kind"], "good" | "act" | "neutral" | "warn"> = {
  perfect: "good",
  working: "good",
  "cut-a": "act",
  "cut-b": "act",
  raise: "act",
  atypical: "neutral",
  stagnation: "warn",
  watch: "neutral",
  collect: "neutral",
};

type Goal = { calories: number; proteinG: number; carbsG: number; fatG: number };

/** Cartão do assistente de check-in. */
export function AssistantCard({
  rec,
  active,
  today,
  week,
}: {
  rec: Recommendation;
  active: Goal | null;
  today: string;
  week: { atypical: boolean; reason: string | null };
}) {
  const next = rec.adjustment && active ? applyAdjustment(active, rec.adjustment) : null;
  const dueDate = new Date(`${today}T00:00:00Z`);
  dueDate.setUTCDate(dueDate.getUTCDate() + rec.daysUntilDue);
  const kg = (n: number) => formatDecimal(n, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <section className="assistant" data-tone={TONE[rec.kind]} aria-labelledby="assistant-h">
      <header className="section-head section-head--first section-head--row">
        <h2 id="assistant-h">Check-in</h2>
        <Sparkles className="size-5 text-ink-2" aria-hidden="true" />
      </header>

      <div className="assistant__card">
        <div className="grid gap-2">
          <p className="assistant__title">{rec.title}</p>
          <p className="assistant__message">{rec.message}</p>
        </div>

        {(rec.waist || rec.weight || rec.arm) && (
          <dl className="assistant__facts">
            {rec.waist && (
              <div>
                <dt>Cintura · semana vs anterior</dt>
                <dd className="num">
                  {formatDecimal(rec.waist.base.value)} → {formatDecimal(rec.waist.current.value)} cm
                </dd>
                <dd>
                  <DeltaBadge
                    tone={toneOf("waistCm", rec.waist.trend)}
                    delta={rec.waist.delta}
                    label={`${formatSigned(rec.waist.delta)} cm · ${TREND_LABEL[rec.waist.trend]}`}
                  />
                </dd>
                <dd className="assistant__note-sm">
                  {RELIABILITY_LABEL[rec.waist.current.reliability]} ({rec.waist.current.count}) ·{" "}
                  {RELIABILITY_LABEL[rec.waist.base.reliability]} ({rec.waist.base.count})
                </dd>
              </div>
            )}
            {rec.weight && (
              <div>
                <dt>Peso · semana vs anterior</dt>
                <dd className="num">
                  {kg(rec.weight.base.value)} → {kg(rec.weight.current.value)} kg
                </dd>
                <dd>
                  <DeltaBadge tone="neutral" delta={rec.weight.delta} label={`${formatSigned(rec.weight.delta)} kg`} />
                </dd>
                <dd className="assistant__note-sm">
                  {rec.weight.current.count} e {rec.weight.base.count} pesagens
                </dd>
              </div>
            )}
            <div>
              <dt>Braço · 4 semanas</dt>
              {rec.arm ? (
                <>
                  <dd>
                    <DeltaBadge
                      tone={toneOf("armRightCm", rec.arm.trend)}
                      delta={rec.arm.delta}
                      label={`${formatSigned(rec.arm.delta)} cm · ${TREND_LABEL[rec.arm.trend]}`}
                    />
                  </dd>
                  <dd className="assistant__note-sm">
                    {formatDayMonth(rec.arm.from)} → {formatDayMonth(rec.arm.to)}
                  </dd>
                </>
              ) : (
                <dd className="assistant__note-sm">—</dd>
              )}
            </div>
            <div>
              <dt>Força</dt>
              <dd>{rec.strengthDropping ? "a cair" : "estável"}</dd>
            </div>
          </dl>
        )}

        {next && active && (
          <div className="assistant__change">
            <span className="num">{active.calories}</span>
            <ArrowRight aria-hidden="true" />
            <span className="num font-semibold">{next.calories} kcal</span>
            <span className="assistant__change-note">
              hidratos {active.carbsG} → {next.carbsG} g · proteína e gordura mantêm-se
            </span>
          </div>
        )}

        {rec.due ? (
          next ? (
            <ApplyButton />
          ) : null
        ) : (
          <p className="assistant__next">
            Próximo check-in daqui a <span className="num font-semibold">{rec.daysUntilDue}</span>{" "}
            {rec.daysUntilDue === 1 ? "dia" : "dias"} ({formatDayMonth(dueDate.toISOString().slice(0, 10))}).
          </p>
        )}

        <AtypicalToggle key={`${week.atypical}-${week.reason ?? ""}`} atypical={week.atypical} reason={week.reason} />
      </div>
    </section>
  );
}
