"use client";

import { Download, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import type { TrackingCounts } from "@/lib/data/habits";
import { RESET_WORD } from "@/lib/habits";
import { haptic } from "@/lib/haptics";
import { exportTracking, resetTracking, type TrackingSnapshot } from "./reset-actions";

/** Descarrega a cópia como ficheiro JSON (no browser). Devolve false se não for possível. */
function download(snapshot: TrackingSnapshot): boolean {
  try {
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `recomp-medidas-${snapshot.exportedAt.slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return true;
  } catch {
    return false;
  }
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * "Recomeçar": apaga todas as medidas, pesagens e dias de água e sono, para voltar
 * a seguir tudo do zero. Pede a palavra de confirmação e guarda uma cópia antes.
 */
export function ResetTracking({ counts }: { counts: TrackingCounts }) {
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const [exporting, startExport] = useTransition();
  const { toast } = useToast();

  const total = counts.measurements + counts.dailyWeights + counts.habitDays;
  const ready = word.trim().toUpperCase() === RESET_WORD;

  function close() {
    setOpen(false);
    setWord("");
    setError(null);
  }

  function saveCopy() {
    startExport(async () => {
      const snapshot = await exportTracking();
      if (download(snapshot)) setCopied(true);
      else toast({ variant: "error", title: "Não foi possível descarregar a cópia" });
    });
  }

  function confirm() {
    start(async () => {
      const res = await resetTracking(word);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      // A cópia do que foi apagado fica sempre do lado do utilizador.
      if (!copied) download(res.snapshot);
      haptic([20, 60, 20]);
      close();
      setCopied(false);
      toast({ variant: "success", title: "Medidas apagadas", description: "Podes começar de novo.", duration: 7000 });
    });
  }

  return (
    <section className="reset" aria-labelledby="reset-h">
      <header className="section-head">
        <h2 id="reset-h">Recomeçar</h2>
      </header>
      <div className="card reset__card">
        <p className="reset__text">
          {total === 0
            ? "Ainda não há registos."
            : [
                counts.measurements > 0 && plural(counts.measurements, "registo de medidas", "registos de medidas"),
                counts.dailyWeights > 0 && plural(counts.dailyWeights, "pesagem", "pesagens"),
                counts.habitDays > 0 && plural(counts.habitDays, "dia de água e sono", "dias de água e sono"),
              ]
                .filter(Boolean)
                .join(" · ")}
        </p>
        <Button variant="danger" disabled={total === 0} onClick={() => setOpen(true)}>
          <Trash2 /> Apagar todas as medidas
        </Button>
      </div>

      <Dialog
        open={open}
        onClose={close}
        title="Apagar todas as medidas?"
        description="Apaga as medidas, as pesagens e os dias de água e sono. Metas, treino e perfil ficam. Não dá para anular."
        size="sm"
      >
        <div className="reset__dialog">
          <Button variant="secondary" loading={exporting} onClick={saveCopy}>
            <Download /> {copied ? "Cópia descarregada" : "Descarregar cópia"}
          </Button>
          <TextField
            label={`Escreve ${RESET_WORD} para confirmar`}
            name="confirmation"
            value={word}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            error={error}
            onChange={(e) => {
              setWord(e.target.value);
              setError(null);
            }}
          />
          <div className="reset__actions">
            <Button variant="ghost" onClick={close}>
              Cancelar
            </Button>
            <Button variant="danger" loading={pending} disabled={!ready} onClick={confirm}>
              <Trash2 /> Apagar tudo
            </Button>
          </div>
        </div>
      </Dialog>
    </section>
  );
}
