import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { MARK_LEFT, MARK_RIGHT } from "@/components/brand/mark";
import { LoginForm } from "./login-form";
import "./login.css";

export const metadata: Metadata = { title: "Iniciar sessão · RECOMP" };

// A barra de estado do telemóvel acompanha o painel azul.
export const viewport: Viewport = { themeColor: "#3c75f4" };

/**
 * Login: o painel azul com a marca a desenhar-se (o mesmo palco da abertura da
 * app) e, por baixo, a folha com o formulário.
 */
export default function LoginPage() {
  return (
    <main className="login-stage">
      <div className="login-hero">
        <span className="login-hero__glow login-hero__glow--a" aria-hidden="true" />
        <span className="login-hero__glow login-hero__glow--b" aria-hidden="true" />
        <svg className="login-curves mark--draw" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
          <path className="mark__l" d={MARK_LEFT} pathLength={1} />
          <path className="mark__r" d={MARK_RIGHT} pathLength={1} />
        </svg>
        <h1 className="login-wordmark">RECOMP</h1>
      </div>
      <div className="login-sheet">
        <Suspense fallback={<div className="login-card login-card--placeholder" />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
