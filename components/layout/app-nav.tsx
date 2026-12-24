"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Plus } from "lucide-react";
import { Mark } from "@/components/brand/mark";
import { haptic } from "@/lib/haptics";
import { NAV_ITEMS, isActive } from "./nav-items";

const REGISTAR = "/registar";

/**
 * Navegação principal.
 * Telemóvel: barra de separadores flutuante em vidro (iOS), com o "Registar"
 * destacado num botão redondo lima ao lado (a ação principal, sempre ao polegar).
 * PC: barra lateral (navigation rail do Material 3) com o mesmo botão no topo.
 * O indicador do separador ativo desliza entre itens com uma mola.
 */
export function AppNav() {
  const pathname = usePathname();
  const currentIndex = NAV_ITEMS.findIndex((i) => isActive(pathname, i.href));
  // Direção da transição de página: item à direita = avançar, à esquerda = recuar.
  const directionOf = (href: string) =>
    NAV_ITEMS.findIndex((i) => i.href === href) > currentIndex ? "nav-forward" : "nav-back";

  const registarActive = isActive(pathname, REGISTAR);

  return (
    <nav className="nav" aria-label="Navegação principal">
      <Link href="/" className="nav__brand" aria-label="RECOMP, ir para o Painel">
        <Mark size={40} />
      </Link>

      <Link
        href={REGISTAR}
        className="nav__fab"
        aria-current={registarActive ? "page" : undefined}
        transitionTypes={registarActive ? undefined : [directionOf(REGISTAR)]}
        onClick={() => haptic(8)}
      >
        <Plus aria-hidden="true" />
        <span className="nav__fab-label">Registar</span>
      </Link>

      <ul className="nav__tabs lg">
        {NAV_ITEMS.filter((i) => i.href !== REGISTAR).map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                className="nav__tab"
                aria-current={active ? "page" : undefined}
                transitionTypes={active ? undefined : [directionOf(href)]}
                onClick={() => haptic(6)}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active"
                    className="nav__pill"
                    transition={{ type: "spring", stiffness: 520, damping: 36 }}
                    aria-hidden="true"
                  />
                )}
                <span className="nav__tab-icon">
                  <Icon aria-hidden="true" />
                </span>
                <span className="nav__tab-label">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
