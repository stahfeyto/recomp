"use client";

import { useEffect } from "react";
import { useToast } from "@/components/ui/toast";

/** A versão com que esta página foi construída (posta no código no build, ver next.config.ts). */
const CURRENT = process.env.BUILD_VERSION ?? "";
/** No mínimo este tempo entre duas verificações (ms). */
const MIN_GAP = 60_000;
/** Com a app aberta e parada, verifica de vez em quando (ms). */
const EVERY = 15 * 60_000;
const RELOADED_KEY = "recomp:reloaded-for";

/** Há alguma coisa a meio que um recarregar estragava? (diálogo aberto ou texto a ser escrito) */
function busy(): boolean {
  if (document.querySelector("dialog[open], .lmodal")) return true;
  const el = document.activeElement;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
}

/**
 * A app instalada no telemóvel fica aberta dias seguidos e não dava pelas versões
 * novas. Isto pergunta ao servidor que versão está publicada sempre que a app
 * volta ao ecrã (e de 15 em 15 minutos); se for outra, recarrega a página. Se
 * houver algo a meio (um diálogo aberto, um campo a ser escrito), em vez de
 * recarregar mostra um aviso com o botão "Atualizar". Não renderiza nada.
 */
export function VersionWatch() {
  const { toast } = useToast();

  useEffect(() => {
    if (!CURRENT) return;
    let last = 0;
    let warned = false;
    let stopped = false;

    async function check() {
      if (stopped || document.visibilityState !== "visible" || Date.now() - last < MIN_GAP) return;
      last = Date.now();
      let published: unknown;
      try {
        const res = await fetch(`/version.json?t=${last}`, { cache: "no-store" });
        if (!res.ok) return;
        published = (await res.json()).v;
      } catch {
        return; // sem rede: tenta na próxima
      }
      if (stopped || typeof published !== "string" || !published || published === CURRENT) return;

      // Já se recarregou por causa desta versão e a página continua antiga: não insistir.
      let alreadyTried = false;
      try {
        alreadyTried = sessionStorage.getItem(RELOADED_KEY) === published;
      } catch {
        // sem sessionStorage: segue
      }
      if (alreadyTried) return;

      const reload = () => {
        try {
          sessionStorage.setItem(RELOADED_KEY, published as string);
        } catch {
          // sem sessionStorage: recarrega na mesma
        }
        window.location.reload();
      };

      if (!busy()) {
        reload();
      } else if (!warned) {
        warned = true;
        toast({
          variant: "info",
          title: "Há uma versão nova",
          duration: 0,
          action: { label: "Atualizar", onClick: reload },
        });
      }
    }

    const onVisible = () => void check();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    window.addEventListener("focus", onVisible);
    const timer = window.setInterval(onVisible, EVERY);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
      window.removeEventListener("focus", onVisible);
      window.clearInterval(timer);
    };
  }, [toast]);

  return null;
}
