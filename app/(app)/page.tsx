import {
  ArrowRight,
  BicepsFlexed,
  Check,
  ChevronRight,
  ChevronsUp,
  Droplet,
  Dumbbell,
  Moon,
  Ruler,
  Weight,
} from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import { Suspense, type CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/button";
import { CountUp } from "@/components/ui/count-up";
import { DeltaBadge } from "@/components/ui/delta-badge";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StreakChip } from "@/components/ui/streak";
import { SHOULDER_WAIST_IDEAL, WAIST_HEIGHT_HEALTHY } from "@/lib/calculations";
import { getDashboardData, type DashboardData } from "@/lib/data/dashboard";
import { formatDateWeekday, formatDayMonth, formatSigned } from "@/lib/format";
import { formatHabit, goalProgress } from "@/lib/habits";
import {
  RELIABILITY_LABEL,
  TREND_LABEL,
  toneOf,
  type AveragedSummary,
  type Comparison,
  type SlowSummary,
} from "@/lib/metrics";
import type { MeasureKey } from "@/lib/measures";
import { formatDecimal } from "@/lib/number";
import { WEEKDAYS } from "@/lib/training";
import { EnergyBar } from "./_painel/energy-bar";
import { HeroLine } from "./_painel/hero-line";
import { RatioMeter } from "./_painel/ratio-meter";
import { Sparkline } from "./_painel/sparkline";
import { TypeBadge } from "./treino/training-types";
import "./_painel/painel.css";

export const metadata: Metadata = { title: "Painel · RECOMP" };

const fmt1 = (n: number) => formatDecimal(n, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmt2 = (n: number) => formatDecimal(n, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function PainelPage() {
  return (
    <Suspense fallback={<PainelSkeleton />}>
      <Painel />
    </Suspense>
  );
}

/**
 * Painel: a cintura num cartão em cor cheia (é ela que decide) com o peso ao
 * lado, o ritual de hoje numa lista agrupada, e o resto em contentores tonais.
 * Todos os números vêm de lib/metrics.ts.
 */
async function Painel() {
  const d = await getDashboardData();

  return (
    <div className="stagger painel">
      <PageHeader eyebrow={formatDateWeekday(d.today)} title={`${d.greeting}, ${d.name}`} />
      <Hero d={d} />
      <Ritual d={d} />
      <Weekly d={d} />
      <div className="pair">
        <TodayTraining d={d} />
        <Goals d={d} />
      </div>
      <Ratios d={d} />
    </div>
  );
}

/* ------------------------------------------------------------------ herói */

function Reliability({ s }: { s: AveragedSummary }) {
  const r = s.current.reliability;
  return r === "fiavel" ? (
    <span className="chip">média de 7 dias ({s.current.count})</span>
  ) : (
    <span className="chip" data-tone="outline">
      {RELIABILITY_LABEL[r]}
    </span>
  );
}

/** Variações de uma média de 7 dias, em etiquetas com a cor certa. */
function Deltas({ s, k, unit }: { s: AveragedSummary; k: MeasureKey; unit: string }) {
  const items: Array<{ label: string; c: Comparison }> = [];
  if (s.previous) items.push({ label: "vs semana anterior", c: s.previous });
  if (s.sinceStart) items.push({ label: "desde o início", c: s.sinceStart });
  if (items.length === 0) return null;
  return (
    <ul className="deltas">
      {items.map(({ label, c }, i) => {
        const tone = toneOf(k, c.trend);
        return (
          <li key={label} className="deltas__item" data-tone={tone} style={{ "--i": i } as CSSProperties}>
            <DeltaBadge tone={tone} delta={c.delta} label={`${formatSigned(c.delta)} ${unit}`} />
            <span>{label}</span>
          </li>
        );
      })}
    </ul>
  );
}

function Hero({ d }: { d: DashboardData }) {
  const w = d.waist;
  const p = d.weight;
  return (
    <div className="hero">
      {/* A cintura é a medida que decide: o cartão maior e o único em cor cheia. */}
      <section className="waist" aria-labelledby="waist-title">
        <span className="waist__sheen" aria-hidden="true" />
        <header className="stat-head">
          <h2 id="waist-title" className="stat-label">
            Cintura
          </h2>
          {w && <Reliability s={w} />}
        </header>
        <p className="figure waist__value">
          {w ? <CountUp value={w.current.value} decimals={1} className="num" /> : <span className="figure__empty">—</span>}
          {w && <span className="figure__unit">cm</span>}
        </p>
        {w && <Deltas s={w} k="waistCm" unit="cm" />}
        {!w && (
          <ButtonLink href="/registar" className="waist__cta">
            Registar hoje <ArrowRight />
          </ButtonLink>
        )}
        <HeroLine average={d.waistSpark} daily={d.waistDaily} unit="cm" label="Cintura nas últimas 8 semanas: média de 7 dias e medições diárias" />
      </section>

      <section className="card weight" aria-labelledby="weight-title">
        <header className="stat-head">
          <h2 id="weight-title" className="stat-label">
            Peso
          </h2>
          {p && <Reliability s={p} />}
        </header>
        <p className="figure weight__value">
          {p ? <CountUp value={p.current.value} decimals={1} className="num" /> : <span className="figure__empty">—</span>}
          {p && <span className="figure__unit">kg</span>}
        </p>
        {p && <Deltas s={p} k="weightKg" unit="kg" />}
        <Sparkline variant="mini" id="weight" label="Média de 7 dias do peso nas últimas 8 semanas" unit="kg" points={d.weightSpark} />
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ hoje */

function Ritual({ d }: { d: DashboardData }) {
  const c = d.checkIn;
  const since = d.due.daysSinceWeekly;
  const items = [
    { key: "peso", label: "Peso", icon: Weight, done: d.due.weightToday, meta: d.due.weightToday ? "Feito hoje" : "Por registar" },
    { key: "cintura", label: "Cintura", icon: Ruler, done: d.due.waistToday, meta: d.due.waistToday ? "Feito hoje" : "Por medir" },
    {
      key: "semanal",
      label: "Braço, peito, ombros",
      icon: BicepsFlexed,
      done: !d.due.weekly,
      meta: d.due.weekly
        ? "Por medir esta semana"
        : since === 0
          ? "Feito hoje"
          : `Feito há ${since} ${since === 1 ? "dia" : "dias"}`,
    },
  ];
  const doneCount = items.filter((i) => i.done).length;

  return (
    <section className="today" aria-labelledby="ritual-title">
      <header className="section-head section-head--row">
        <h2 id="ritual-title">Hoje</h2>
        <span className="steps" role="img" aria-label={`${doneCount} de ${items.length} feitos`}>
          {items.map((i, n) => (
            <i key={i.key} data-done={i.done || undefined} style={{ "--i": n } as CSSProperties} />
          ))}
        </span>
      </header>
      <div className="today__grid">
        <ol className="card card--flush rows">
          {items.map(({ key, label, icon: Icon, done, meta }) => {
            const body = (
              <>
                <span className="row__lead" aria-hidden="true">
                  {done ? <Check /> : <Icon />}
                </span>
                <span className="row__text">
                  <span className="row__title">{label}</span>
                  <span className="row__meta">{meta}</span>
                </span>
                {!done && <ChevronRight className="row__chevron" aria-hidden="true" />}
              </>
            );
            return (
              <li key={key} className="row" data-state={done ? "done" : "todo"}>
                {done ? (
                  <div className="row__inner">{body}</div>
                ) : (
                  <Link href="/registar" className="row__inner">
                    {body}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>

        <div className="card checkin">
          <p className="stat-label">Próximo check-in</p>
          {c ? (
            c.daysLeft > 0 ? (
              <p className="checkin__value">
                <span className="figure num">{c.daysLeft}</span>
                <span className="checkin__unit">
                  {c.daysLeft === 1 ? "dia" : "dias"} · {formatDayMonth(c.date)}
                </span>
              </p>
            ) : (
              <p className="figure checkin__due">Disponível</p>
            )
          ) : (
            <p className="checkin__value">
              <span className="figure num">—</span>
            </p>
          )}
          <StreakChip days={d.streak} />
          {c && c.daysLeft <= 0 ? (
            <ButtonLink href="/metas" variant="action" className="checkin__action">
              Ver recomendação <ArrowRight />
            </ButtonLink>
          ) : (
            <ButtonLink href="/registar" variant="primary" className="checkin__action">
              Registar hoje <ArrowRight />
            </ButtonLink>
          )}
        </div>
      </div>
      {d.habits.available && <HabitTiles h={d.habits} />}
    </section>
  );
}

/** Água, flexões e sono de hoje, em ladrilhos que levam ao Registar. */
function HabitTiles({ h }: { h: DashboardData["habits"] }) {
  const progress = goalProgress(h.waterL, h.waterGoalL);
  const pushProgress = goalProgress(h.pushups, h.pushupsGoal);
  return (
    <div className="habit-tiles">
      <Link href="/registar#habitos" className="card habit-tile" data-done={progress >= 1 || undefined}>
        <span className="habit-tile__head">
          <span className="row__lead habit-tile__icon" aria-hidden="true">
            <Droplet />
          </span>
          <span className="stat-label">Água</span>
        </span>
        <span className="figure habit-tile__value">
          {h.waterL !== null ? formatHabit(h.waterL) : <span className="figure__empty">0</span>}
          <span className="figure__unit">/ {formatHabit(h.waterGoalL)} L</span>
        </span>
        <span
          className="habit-tile__bar"
          role="img"
          aria-label={`${Math.round(progress * 100)}% da meta de água`}
          style={{ "--p": `${progress * 100}%` } as CSSProperties}
        >
          <i />
        </span>
      </Link>
      <Link href="/registar#habitos" className="card habit-tile" data-done={pushProgress >= 1 || undefined}>
        <span className="habit-tile__head">
          <span className="row__lead habit-tile__icon" aria-hidden="true">
            <ChevronsUp />
          </span>
          <span className="stat-label">Flexões</span>
        </span>
        <span className="figure habit-tile__value">
          {h.pushups !== null ? formatHabit(h.pushups) : <span className="figure__empty">0</span>}
          <span className="figure__unit">/ {formatHabit(h.pushupsGoal)}</span>
        </span>
        <span
          className="habit-tile__bar"
          role="img"
          aria-label={`${Math.round(pushProgress * 100)}% da meta de flexões`}
          style={{ "--p": `${pushProgress * 100}%` } as CSSProperties}
        >
          <i />
        </span>
      </Link>
      <Link href="/registar#habitos" className="card habit-tile habit-tile--wide">
        <span className="habit-tile__head">
          <span className="row__lead habit-tile__icon" aria-hidden="true">
            <Moon />
          </span>
          <span className="stat-label">Sono</span>
        </span>
        <span className="figure habit-tile__value">
          {h.sleepH !== null ? formatHabit(h.sleepH) : <span className="figure__empty">—</span>}
          {h.sleepH !== null && <span className="figure__unit">h</span>}
        </span>
      </Link>
    </div>
  );
}

/* ---------------------------------------------------------------- semana */

function WeeklyStat({
  label,
  sub,
  k,
  s,
  extra,
}: {
  label: string;
  sub?: string;
  k: MeasureKey;
  s: SlowSummary | null;
  extra?: string | null;
}) {
  const tone = s?.vsLast ? toneOf(k, s.vsLast.trend) : null;
  return (
    <div className="card wstat">
      <p className="stat-label">
        {label}
        {sub && <span className="wstat__sub"> · {sub}</span>}
      </p>
      {s ? (
        <>
          <p className="figure wstat__value">
            <CountUp value={s.latest.value} decimals={1} className="num" />
            <span className="figure__unit">cm</span>
          </p>
          {s.vsLast && tone && (
            <p className="wstat__delta">
              <span className="chip" data-tone={tone === "good" || tone === "bad" ? tone : undefined}>
                <DeltaBadge tone={tone} delta={s.vsLast.delta} label={`${formatSigned(s.vsLast.delta)} cm`} />
              </span>
              <span>vs {formatDayMonth(s.vsLast.previous.date)}</span>
            </p>
          )}
          {(s.fourWeeks || extra) && (
            <p className="wstat__note">
              {s.fourWeeks ? `4 semanas: ${TREND_LABEL[s.fourWeeks.trend]} (${formatSigned(s.fourWeeks.delta)} cm)` : null}
              {extra && <span className="block">{extra}</span>}
            </p>
          )}
        </>
      ) : (
        <p className="figure wstat__value">
          <span className="figure__empty">—</span>
        </p>
      )}
    </div>
  );
}

function Weekly({ d }: { d: DashboardData }) {
  // Sem nenhuma medida semanal ainda: a secção não aparece (três ladrilhos vazios não dizem nada).
  if (!d.arm && !d.chest && !d.shoulders) return null;
  return (
    <section aria-labelledby="weekly-title">
      <header className="section-head">
        <h2 id="weekly-title">Semana</h2>
      </header>
      <div className="weekly__grid">
        <WeeklyStat
          label="Braço"
          sub="média D/E"
          k="armRightCm"
          s={d.arm}
          extra={
            d.armSides
              ? `D ${fmt1(d.armSides.right)} · E ${fmt1(d.armSides.left)} · diferença ${fmt1(Math.abs(d.armSides.right - d.armSides.left))} cm`
              : null
          }
        />
        <WeeklyStat label="Peito" k="chestCm" s={d.chest} />
        <WeeklyStat label="Ombros" k="shouldersCm" s={d.shoulders} />
      </div>
    </section>
  );
}

/* ------------------------------------------------------- treino e metas */

function TodayTraining({ d }: { d: DashboardData }) {
  const t = d.training;
  return (
    <section className="pair__col" aria-labelledby="training-title">
      <header className="section-head section-head--row">
        <h2 id="training-title">Treino de hoje</h2>
        <span className="chip">
          <Dumbbell aria-hidden="true" /> {WEEKDAYS[d.weekday]}
        </span>
      </header>
      <div className="card card--flush training">
        {t ? (
          <>
            <div className="training__head">
              <p className="figure training__name">{t.title}</p>
              <TypeBadge type={t.type} />
              {t.notes && <p className="training__notes">{t.notes}</p>}
            </div>
            {t.exercises.length > 0 && (
              <ol className="exercise-list">
                {t.exercises.map((e, i) => (
                  <li key={e.id}>
                    <span className="exercise-list__n num">{i + 1}</span>
                    <span className="exercise-list__name">{e.name}</span>
                    <span className="exercise-list__reps num">
                      {[e.sets && `${e.sets} ×`, e.reps].filter(Boolean).join(" ")}
                      {e.toFailure && <span className="text-good-ink"> · até à falha</span>}
                    </span>
                  </li>
                ))}
              </ol>
            )}
            <div className="card__foot">
              <ButtonLink href="/treino" variant="secondary">
                Plano semanal <ArrowRight />
              </ButtonLink>
            </div>
          </>
        ) : (
          <div className="training__head">
            <p className="figure training__name"><span className="figure__empty">—</span></p>
          </div>
        )}
      </div>
    </section>
  );
}

function Goals({ d }: { d: DashboardData }) {
  return (
    <section className="pair__col" aria-labelledby="goals-title">
      <header className="section-head section-head--row">
        <h2 id="goals-title">Metas</h2>
        {d.activeGoal && (
          <span className="chip">
            {d.activeGoal.label} · desde {formatDayMonth(d.activeGoal.effectiveFrom)}
          </span>
        )}
      </header>
      <div className="card goals">
        {d.activeGoal ? (
          <>
            <EnergyBar goal={d.activeGoal} weightKg={d.weight?.current.value ?? null} />
            <ButtonLink href="/metas" variant="secondary" className="justify-self-start">
              Metas e check-in <ArrowRight />
            </ButtonLink>
          </>
        ) : (
          <p className="figure energy__total">
            <span className="figure__empty">—</span>
          </p>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ proporções */

function Ratios({ d }: { d: DashboardData }) {
  if (!d.shoulderWaist && !d.waistHeight) return null;
  return (
    <section aria-labelledby="ratios-title">
      <header className="section-head">
        <h2 id="ratios-title">Proporções</h2>
      </header>
      <div className="ratios">
        <div className="card ratio">
          <p className="stat-label">Ombros / cintura</p>
          {d.shoulderWaist ? (
            <>
              <p className="figure ratio__value num">{fmt2(d.shoulderWaist)}</p>
              <RatioMeter value={d.shoulderWaist} min={1.2} max={1.7} mark={SHOULDER_WAIST_IDEAL} markLabel="ideal" />
              <p className="ratio__note">
                {d.shoulderWaist >= SHOULDER_WAIST_IDEAL
                  ? "No ideal estético."
                  : `Faltam ${fmt2(SHOULDER_WAIST_IDEAL - d.shoulderWaist)} para o ideal: menos cintura, mais ombro.`}
              </p>
            </>
          ) : (
            <p className="figure ratio__value"><span className="figure__empty">—</span></p>
          )}
        </div>
        <div className="card ratio">
          <p className="stat-label">Cintura / altura</p>
          {d.waistHeight ? (
            <>
              <p className="figure ratio__value num">{fmt2(d.waistHeight)}</p>
              <RatioMeter value={d.waistHeight} min={0.4} max={0.6} mark={WAIST_HEIGHT_HEALTHY} markLabel="limite" goodBelow />
              <p className="ratio__note">
                {d.waistHeight < WAIST_HEIGHT_HEALTHY
                  ? `Zona saudável (abaixo de ${fmt2(WAIST_HEIGHT_HEALTHY)}).`
                  : `Acima de ${fmt2(WAIST_HEIGHT_HEALTHY)}: o objetivo é descer a cintura.`}
              </p>
            </>
          ) : (
            <p className="figure ratio__value"><span className="figure__empty">—</span></p>
          )}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- skeleton */

function PainelSkeleton() {
  return (
    <div aria-busy="true" aria-label="A carregar o painel" className="painel">
      <div className="grid gap-2 px-1 pb-6 pt-1">
        <Skeleton width={160} height={14} />
        <Skeleton width={280} height={44} radius={12} />
      </div>
      <div className="hero">
        <Skeleton height={380} radius={32} />
        <Skeleton height={220} radius={28} />
      </div>
      <div className="grid gap-3 pt-10">
        <Skeleton height={216} radius={28} />
        <Skeleton height={160} radius={28} />
      </div>
    </div>
  );
}
