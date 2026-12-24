import { useId } from "react";
import { cn } from "@/lib/cn";

/** Os dois traços da marca (num quadro de 64): usados aqui, no ícone da app e na abertura. */
export const MARK_LEFT = "M16 15C26 24 27 36 22 49";
export const MARK_RIGHT = "M48 15C38 24 37 36 42 49";

/**
 * Marca do RECOMP: duas curvas que apertam ao meio (ombros largos, cintura
 * estreita): a silhueta que a app persegue.
 * `draw`: os traços desenham-se ao aparecer (login); parado com "reduzir movimento".
 */
export function Mark({ size = 28, draw = false, className }: { size?: number; draw?: boolean; className?: string }) {
  // id próprio por instância: há duas marcas na página (cabeçalho e barra lateral)
  // e a que está escondida não pode ser a dona do gradiente.
  const bg = useId();
  return (
    <svg
      className={cn("mark", draw && "mark--draw", className)}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={bg} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0" stopColor="#5b8ff8" />
          <stop offset="0.5" stopColor="#3c75f4" />
          <stop offset="1" stopColor="#2456d6" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#${bg})`} />
      <path
        className="mark__l"
        d={MARK_LEFT}
        pathLength={1}
        fill="none"
        stroke="#fff"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        className="mark__r"
        d={MARK_RIGHT}
        pathLength={1}
        fill="none"
        stroke="#fff"
        strokeWidth="7"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Marca + nome, para o cabeçalho e o login. */
export function Wordmark({ size = 26, className }: { size?: number; className?: string }) {
  return (
    <span className={cn("wordmark", className)}>
      <Mark size={size} />
      <span className="wordmark__text">RECOMP</span>
    </span>
  );
}
