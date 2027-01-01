"use client";

import { Pencil, Trash2, TriangleAlert } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { lastKnownValues } from "@/lib/calculations";
import { comparePoints, toneOf } from "@/lib/metrics";
import type { MeasurementRow } from "@/lib/data/measurements";
import { formatDate, formatSigned } from "@/lib/format";
import { MEASURES } from "@/lib/measures";
import { formatDecimal } from "@/lib/number";
import { deleteMeasurement, restoreMeasurement } from "./actions";
import { DeltaBadge } from "@/components/ui/delta-badge";
import { MeasurementForm } from "./measurement-form";

/** Quantos registos aparecem de cada vez. */
const PAGE = 14;

/** Histórico dos registos (mais recente primeiro), com editar e apagar. */
export function MeasurementHistory({
  rows,
  today,
}: {
  rows: MeasurementRow[];
  today: string;
}) {
  const [editing, setEditing] = useState<MeasurementRow | null>(null);
  const [confirming, setConfirming] = useState<MeasurementRow | null>(null);
  // Com medições diárias a lista cresce depressa: mostra os mais recentes e o resto a pedido.
  const [shown, setShown] = useState(PAGE);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  function confirmDelete(row: MeasurementRow) {
    startTransition(async () => {
      const deleted = await deleteMeasurement(row.id);
      setConfirming(null);
      if (!deleted) {
        toast({ variant: "error", title: "Este registo já não existe." });
        return;
      }
      toast({
        variant: "info",
        title: `Registo de ${formatDate(deleted.date)} apagado`,
        action: {
          label: "Anular",
          onClick: () =>
            startTransition(async () => {
              const ok = await restoreMeasurement(deleted);
              toast(
                ok
                  ? { variant: "success", title: "Registo reposto" }
                  : { variant: "error", title: "Não foi possível repor", description: "Já existe um registo nessa data." },
              );
            }),
        },
      });
    });
  }

  if (rows.length === 0) {
    return (
      <p className="card history__empty">Ainda sem registos.</p>
    );
  }

  return (
    <>
      <ol className="history">
        {rows.slice(0, shown).map((row) => {
          const previous = lastKnownValues(rows, { beforeDate: row.date });
          const shown = MEASURES.filter((m) => typeof row[m.key] === "number");
          return (
            <li key={row.id}>
              <article className="history__item" aria-labelledby={`h-${row.id}`}>
                <header className="history__head">
                  <h3 id={`h-${row.id}`} className="history__date">
                    {formatDate(row.date)}
                  </h3>
                  {row.strengthDropping && (
                    <span className="history__flag">
                      <TriangleAlert aria-hidden="true" /> Força a cair
                    </span>
                  )}
                  <div className="ml-auto flex gap-1">
                    <Button variant="ghost" icon aria-label={`Editar registo de ${formatDate(row.date)}`} onClick={() => setEditing(row)}>
                      <Pencil />
                    </Button>
                    <Button variant="ghost" icon aria-label={`Apagar registo de ${formatDate(row.date)}`} onClick={() => setConfirming(row)}>
                      <Trash2 />
                    </Button>
                  </div>
                </header>

                <dl className="history__grid">
                  {shown.map((m) => {
                    const value = row[m.key] as number;
                    const prev = previous[m.key];
                    // Valor isolado vs registo anterior: < 0,5 cm conta como igual (lib/metrics).
                    const c = prev ? comparePoints({ date: row.date, value }, prev) : null;
                    return (
                      <div key={m.key} className="history__cell">
                        <dt className="history__label">{m.short}</dt>
                        <dd className="figure history__value">
                          {formatDecimal(value)}
                          <span className="figure__unit">{m.unit}</span>
                        </dd>
                        {c && (
                          <dd>
                            <DeltaBadge tone={toneOf(m.key, c.trend)} delta={c.delta} label={`${formatSigned(c.delta)} ${m.unit}`} />
                          </dd>
                        )}
                      </div>
                    );
                  })}
                </dl>

                {row.notes && <p className="history__notes">{row.notes}</p>}
              </article>
            </li>
          );
        })}
      </ol>

      {rows.length > shown && (
        <Button variant="secondary" block className="history__more" onClick={() => setShown((n) => n + PAGE * 2)}>
          Mostrar mais ({rows.length - shown})
        </Button>
      )}

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? `Editar ${formatDate(editing.date)}` : "Editar"}
        size="lg"
      >
        {editing && (
          <MeasurementForm
            key={editing.id}
            today={today}
            initial={editing}
            lastValues={lastKnownValues(rows, { excludeId: editing.id, beforeDate: editing.date })}
            onDone={() => setEditing(null)}
          />
        )}
      </Dialog>

      <Dialog
        open={confirming !== null}
        onClose={() => setConfirming(null)}
        title="Apagar registo?"
        size="sm"
      >
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirming(null)}>
            Cancelar
          </Button>
          <Button variant="danger" loading={pending} onClick={() => confirming && confirmDelete(confirming)}>
            <Trash2 /> Apagar registo
          </Button>
        </div>
      </Dialog>
    </>
  );
}
