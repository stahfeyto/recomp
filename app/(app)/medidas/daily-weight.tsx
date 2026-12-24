"use client";

import { Plus, Scale, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { DailyWeightForm } from "@/components/forms/daily-weight-form";
import { useToast } from "@/components/ui/toast";
import type { DailyWeightRow } from "@/lib/data/measurements";
import { formatDayMonth } from "@/lib/format";
import { formatDecimal } from "@/lib/number";
import { deleteDailyWeight, restoreDailyWeight } from "./actions";

/** Cartão "Pesagem diária": média de 7 dias, últimas pesagens e registo rápido. */
export function DailyWeightCard({
  today,
  weekly,
  todayWeight,
  recent,
}: {
  today: string;
  weekly: { value: number; count: number } | null;
  todayWeight: DailyWeightRow | null;
  recent: DailyWeightRow[];
}) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const [, startTransition] = useTransition();

  function remove(row: DailyWeightRow) {
    startTransition(async () => {
      const deleted = await deleteDailyWeight(row.id);
      if (!deleted) return;
      toast({
        variant: "info",
        title: `Pesagem de ${formatDayMonth(deleted.date)} apagada`,
        action: {
          label: "Anular",
          onClick: () =>
            startTransition(async () => {
              const ok = await restoreDailyWeight(deleted);
              toast(ok ? { variant: "success", title: "Pesagem reposta" } : { variant: "error", title: "Não foi possível repor" });
            }),
        },
      });
    });
  }

  return (
    <section className="medidas__weight" aria-labelledby="peso-h">
      <header className="section-head section-head--first section-head--row">
        <h2 id="peso-h">Pesagem diária</h2>
        <Scale className="size-5 text-ink-2" aria-hidden="true" />
      </header>
      <div className="card weight-card">
        <p className="stat-label">Média de 7 dias</p>

      {weekly ? (
        <p className="figure weight-card__value">
          {formatDecimal(weekly.value, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}
          <span className="figure__unit">kg</span>
        </p>
      ) : (
        <p className="figure weight-card__value">
          <span className="figure__empty">—</span>
        </p>
      )}
      {weekly && (
        <p className="weight-card__count">
          {weekly.count} {weekly.count === 1 ? "pesagem" : "pesagens"} nos últimos 7 dias
        </p>
      )}

      <Button variant={todayWeight ? "secondary" : "primary"} block onClick={() => setOpen(true)}>
        <Plus /> {todayWeight ? `Hoje: ${formatDecimal(todayWeight.weightKg)} kg · alterar` : "Registar pesagem de hoje"}
      </Button>

      {recent.length > 0 && (
        <ul className="weight-card__list" aria-label="Últimas pesagens">
          {recent.slice(0, 7).map((w) => (
            <li key={w.id}>
              <span className="weight-card__date">{formatDayMonth(w.date)}</span>
              <span className="num weight-card__kg">{formatDecimal(w.weightKg)} kg</span>
              <Button
                variant="ghost"
                icon
                className="ml-auto"
                aria-label={`Apagar pesagem de ${formatDayMonth(w.date)}`}
                onClick={() => remove(w)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} title="Pesagem diária" size="sm">
        <DailyWeightForm today={today} defaultWeight={todayWeight?.weightKg} onDone={() => setOpen(false)} />
      </Dialog>
    </section>
  );
}
