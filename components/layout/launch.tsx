"use client";

import { useLayoutEffect } from "react";
import { MARK_LEFT, MARK_RIGHT } from "@/components/brand/mark";
import { isMidInteraction } from "@/lib/busy";

/** Duração total (ms): tem de cobrir a sequência em app-shell.css (.launch). */
const TOTAL = 3100;
/** A app instalada repete a abertura ao voltar ao ecrã depois deste tempo em segundo plano (ms). */
const RESUME_AFTER = 10_000;

/** A correr como app instalada (ecrã principal), e não num separador do browser? */
function installed(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * Abertura da app: as duas curvas da marca desenham-se afastadas e apertam ao
 * meio (a cintura a fechar), o nome sobe letra a letra, ondas saem do centro e
 * o ecrã abre-se em íris para a página, que entra com mola.
 *
 * Quando corre:
 * - sempre que a página é carregada (app aberta de raiz): ligada antes do
 *   primeiro paint pelo script do layout (ver launch-boot.ts);
 * - na app instalada, sempre que volta ao ecrã depois de pelo menos 10 s em
 *   segundo plano (o telemóvel mantém a app viva, por isso aí não há
 *   carregamento). Num separador do browser isto não se aplica: trocar de
 *   separador não é "abrir a app".
 * Nunca corre com "reduzir movimento" nem por cima de algo a meio (um diálogo
 * aberto, um campo a ser escrito).
 *
 * A sequência é toda CSS, ligada por html[data-launch]; aqui liga-se no regresso
 * e desliga-se no fim.
 */
export function Launch() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    let timer: number | undefined;
    let hiddenAt = 0;

    const end = () => {
      delete root.dataset.launch;
    };
    // A abertura ligada pelo script do layout (carregamento da página): só falta desligá-la.
    if ("launch" in root.dataset) timer = window.setTimeout(end, TOTAL);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      const away = hiddenAt ? Date.now() - hiddenAt : 0;
      hiddenAt = 0;
      if (away < RESUME_AFTER || "launch" in root.dataset || !installed()) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || isMidInteraction()) return;
      root.dataset.launch = "";
      window.clearTimeout(timer);
      timer = window.setTimeout(end, TOTAL);
    };

    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearTimeout(timer);
    };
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
