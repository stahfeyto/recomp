"use client";

import { useLayoutEffect } from "react";
import { MARK_LEFT, MARK_RIGHT } from "@/components/brand/mark";
import { LAUNCH_KEY } from "./launch-boot";

/** Duração total (ms): tem de cobrir a sequência em app-shell.css (.launch). */
const TOTAL = 3100;

/**
 * Abertura da app: as duas curvas da marca desenham-se afastadas e apertam ao
 * meio (a cintura a fechar), o nome sobe letra a letra, ondas saem do centro e o ecrã abre-se em íris para o Painel,
 * que entra com mola. Uma vez por sessão (cada vez que a app é aberta).
 * A sequência é toda CSS, ligada por html[data-launch] (posto pelo script do
 * layout, ver launch-boot.ts); aqui só se desliga no fim.
 */
export function Launch() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (!("launch" in root.dataset)) {
      // Chegada por navegação no cliente (depois do login): o script não correu.
      try {
        sessionStorage.setItem(LAUNCH_KEY, "1");
      } catch {
        // sem sessionStorage: nada a guardar
      }
      return;
    }
    const t = window.setTimeout(() => delete root.dataset.launch, TOTAL);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="launch" aria-hidden="true">
      <span className="launch__glow launch__glow--a" />
      <span className="launch__glow launch__glow--b" />
      <span className="launch__wave" />
      <span className="launch__wave" />
      <span className="launch__wave" />
      <div className="launch__stack">
        <svg className="launch__mark" viewBox="0 0 64 64" width="220" height="220">
          <path className="launch__curve launch__curve--l" d={MARK_LEFT} pathLength={1} />
          <path className="launch__curve launch__curve--r" d={MARK_RIGHT} pathLength={1} />
        </svg>
        <p className="launch__name">
          {"RECOMP".split("").map((ch, i) => (
            <span key={i} style={{ animationDelay: `${760 + i * 55}ms` }}>
              {ch}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}
