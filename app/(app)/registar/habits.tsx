"use client";

import { Check, ChevronsUp, Droplet, Minus, Moon, Pencil, Plus } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useId, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import type { HabitsToday } from "@/lib/data/habits";
import {
  HABITS,
  formatHabit,
  goalProgress,
  parseHabitValue,
  parsePushupsGoal,
  parseWaterGoal,
  stepHabit,
  type HabitKind,
  type Parsed,
} from "@/lib/habits";
import { haptic } from "@/lib/haptics";
import { saveHabit, savePushupsGoal, saveWaterGoal, type HabitResult } from "./habit-actions";

/** Espera depois do último toque antes de gravar (ms): vários toques seguidos = uma gravação. */
const SAVE_DELAY = 600;

type SaveState = "idle" | "saving" | "saved" | "error";

/**
 * Valor de um hábito com gravação automática: cada alteração fica logo no ecrã e
 * é gravada pouco depois do último toque. Devolve o texto do campo, o número
 * válido atual e as formas de o mudar.
 */
function useHabit(kind: HabitKind, date: string, initial: number | null) {
  const { toast } = useToast();
  const [text, setText] = useState(initial === null ? "" : formatHabit(initial));
  const [value, setValue] = useState<number | null>(initial);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<SaveState>("idle");
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef<number | null>(initial);
  const [, start] = useTransition();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function schedule(next: number | null) {
    latest.current = next;
    setValue(next);
    setState("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      start(async () => {
        const sent = latest.current;
        const res = await saveHabit(kind, date, sent);
        // Se entretanto houve outra alteração, o estado é o dessa.
        if (latest.current !== sent) return;
        if (res.ok) {
          setState("saved");
        } else {
          setState("error");
          toast({ variant: "error", title: res.message });
        }
      });
    }, SAVE_DELAY);
  }

  function write(raw: string) {
    setText(raw);
    const parsed = parseHabitValue(kind, raw);
    if (!parsed.ok) {
      setError(parsed.error);
      window.clearTimeout(timer.current);
      setState("idle");
      return;
    }
    setError(null);
    schedule(parsed.value);
  }

  function add(delta: number) {
    const next = stepHabit(kind, latest.current, delta);
    setText(formatHabit(next));
    setError(null);
    haptic(8);
    schedule(next);
  }

  return { text, error, state, value, write, add };
}

function SavedMark({ state }: { state: SaveState }) {
  if (state === "saved") {
    return (
      <span className="habit__saved" role="status">
        <Check aria-hidden="true" /> Guardado
      </span>
    );
  }
  if (state === "saving") {
    return (
      <span className="habit__saved habit__saved--busy" role="status">
        A guardar…
      </span>
    );
  }
  return null;
}

/** O mostrador de um hábito: rótulo, botões ± e o número grande (mesmas classes do peso e da cintura). */
function HabitDial({
  kind,
  icon,
  habit,
  action,
  children,
}: {
  kind: HabitKind;
  icon: ReactNode;
  habit: ReturnType<typeof useHabit>;
  /** Ação à direita do rótulo (ex.: mudar a meta). */
  action?: ReactNode;
  children?: ReactNode;
}) {
  const id = useId();
  const h = HABITS[kind];
  const stepText = formatHabit(h.step);

  const button = (delta: number) => (
    <span className="stepper__btn-wrap">
      <motion.button
        type="button"
        className="stepper__btn"
        aria-label={`${delta < 0 ? "Menos" : "Mais"} ${stepText} ${h.unit}`.trim()}
        whileTap={{ scale: 0.88 }}
        transition={{ type: "spring", stiffness: 650, damping: 30 }}
        onClick={() => habit.add(delta)}
      >
        {delta < 0 ? <Minus /> : <Plus />}
      </motion.button>
    </span>
  );

  return (
    <div className="stepper habit" data-kind={kind} data-unitless={h.unit ? undefined : ""}>
      <div className="stepper__head">
        <label htmlFor={id} className="stepper__label habit__label">
          <span className="habit__icon" aria-hidden="true">
            {icon}
          </span>
          {h.label}
        </label>
        {action ?? <SavedMark state={habit.state} />}
      </div>
      <div className="stepper__row">
        {button(-h.step)}
        <div className="input-affix stepper__input">
          <input
            id={id}
            className="input input--xl"
            inputMode={h.unit ? "decimal" : "numeric"}
            autoComplete="off"
            placeholder="0"
            value={habit.text}
            aria-invalid={habit.error ? true : undefined}
            onChange={(e) => habit.write(e.target.value)}
          />
          {h.unit && (
            <span className="input-affix__unit" aria-hidden="true">
              {h.unit}
            </span>
          )}
        </div>
        {button(h.step)}
      </div>
      {habit.error && <p className="field__error text-center">{habit.error}</p>}
      {children}
    </div>
  );
}

/** O que muda entre os hábitos com meta (água e flexões). */
type GoalHabitConfig = {
  kind: "water" | "pushups";
  icon: ReactNode;
  /** Valores dos atalhos "+…". */
  quick: number[];
  /** Título do diálogo da meta e rótulo do campo. */
  goalTitle: string;
  goalLabel: string;
  /** Nome para leitores de ecrã, ex.: "Água bebida face à meta". */
  barLabel: string;
  parseGoal: (raw: string) => Parsed<number>;
  saveGoal: (value: number) => Promise<HabitResult>;
  /** Mensagem depois de mudar a meta, ex.: "Meta de água: 3 L". */
  goalSaved: (value: number) => string;
};

const withUnit = (text: string, unit: string) => (unit ? `${text} ${unit}` : text);

/** Um hábito com meta: mostrador, atalhos, barra até à meta e a meta (que se pode mudar). */
function GoalHabit({
  config,
  date,
  initial,
  initialGoal,
}: {
  config: GoalHabitConfig;
  date: string;
  initial: number | null;
  initialGoal: number;
}) {
  const { kind } = config;
  const unit = HABITS[kind].unit;
  const habit = useHabit(kind, date, initial);
  const { toast } = useToast();
  const [goal, setGoal] = useState(initialGoal);
  const [open, setOpen] = useState(false);
  const [goalText, setGoalText] = useState(formatHabit(initialGoal));
  const [goalError, setGoalError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const progress = goalProgress(habit.value, goal);
  const done = progress >= 1;
  const left = Math.max(0, Math.round((goal - (habit.value ?? 0)) * 100) / 100);

  function submitGoal() {
    const parsed = config.parseGoal(goalText);
    if (!parsed.ok) {
      setGoalError(parsed.error);
      return;
    }
    start(async () => {
      const res = await config.saveGoal(parsed.value);
      if (!res.ok) {
        setGoalError(res.message);
        return;
      }
      setGoal(parsed.value);
      setOpen(false);
      haptic(10);
      toast({ variant: "success", title: config.goalSaved(parsed.value) });
    });
  }

  return (
    <>
      <HabitDial
        kind={kind}
        icon={config.icon}
        habit={habit}
        action={
          <button
            type="button"
            className="habit__goal"
            onClick={() => {
              setGoalText(formatHabit(goal));
              setGoalError(null);
              setOpen(true);
            }}
          >
            Meta {withUnit(formatHabit(goal), unit)} <Pencil aria-hidden="true" />
          </button>
        }
      >
        <div
          className="habit__bar"
          data-done={done || undefined}
          role="progressbar"
          aria-label={config.barLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          style={{ "--p": `${progress * 100}%` } as CSSProperties}
        >
          <span className="habit__fill" />
        </div>
        <div className="habit__foot">
          <span className="habit__quick">
            {config.quick.map((n) => (
              <button key={n} type="button" className="habit__chip" onClick={() => habit.add(n)}>
                +{withUnit(formatHabit(n), unit)}
              </button>
            ))}
          </span>
          <span className="habit__status num" data-done={done || undefined}>
            {habit.state === "saving"
              ? "A guardar…"
              : done
                ? "Meta cumprida"
                : `${left === 1 && !unit ? "Falta" : "Faltam"} ${withUnit(formatHabit(left), unit)}`}
          </span>
        </div>
      </HabitDial>

      <Dialog open={open} onClose={() => setOpen(false)} title={config.goalTitle} size="sm">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            submitGoal();
          }}
        >
          <TextField
            label={config.goalLabel}
            name={`${kind}Goal`}
            unit={unit || undefined}
            size="xl"
            decimal
            value={goalText}
            error={goalError}
            onChange={(e) => {
              setGoalText(e.target.value);
              setGoalError(null);
            }}
          />
          <Button type="submit" variant="primary" size="lg" block loading={pending}>
            {pending ? "A guardar…" : "Guardar meta"}
          </Button>
        </form>
      </Dialog>
    </>
  );
}

const WATER: GoalHabitConfig = {
  kind: "water",
  icon: <Droplet />,
  quick: [0.5, 1],
  goalTitle: "Meta de água",
  goalLabel: "Litros por dia",
  barLabel: "Água bebida face à meta",
  parseGoal: parseWaterGoal,
  saveGoal: saveWaterGoal,
  goalSaved: (v) => `Meta de água: ${formatHabit(v)} L`,
};

const PUSHUPS: GoalHabitConfig = {
  kind: "pushups",
  icon: <ChevronsUp />,
  quick: [10, 20],
  goalTitle: "Meta de flexões",
  goalLabel: "Flexões por dia",
  barLabel: "Flexões feitas face à meta",
  parseGoal: parsePushupsGoal,
  saveGoal: savePushupsGoal,
  goalSaved: (v) => `Meta de flexões: ${formatHabit(v)} por dia`,
};

/** Horas dormidas na última noite. */
function Sleep({ data }: { data: HabitsToday }) {
  const habit = useHabit("sleep", data.today, data.sleepH);
  return <HabitDial kind="sleep" icon={<Moon />} habit={habit} />;
}

/** Água, sono e flexões de hoje, no Registar. Gravam sozinhos, sem botão. */
export function Habits({ data }: { data: HabitsToday }) {
  return (
    <div className="today-form">
      <GoalHabit config={WATER} date={data.today} initial={data.waterL} initialGoal={data.waterGoalL} />
      <GoalHabit config={PUSHUPS} date={data.today} initial={data.pushups} initialGoal={data.pushupsGoal} />
      <Sleep data={data} />
    </div>
  );
}
