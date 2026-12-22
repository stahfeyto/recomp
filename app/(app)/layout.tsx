import Link from "next/link";
import { Wordmark } from "@/components/brand/mark";
import { AccountMenu } from "@/components/layout/account-menu";
import { AppBackground } from "@/components/layout/app-background";
import { CommandPalette, CommandPaletteTrigger } from "@/components/layout/command-palette";
import { Dock } from "@/components/layout/dock";
import { InstallApp } from "@/components/layout/install-app";
import { LoginReveal } from "@/components/layout/login-reveal";
import { Providers } from "@/components/layout/providers";
import { SpotlightLayer } from "@/components/layout/spotlight-layer";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import "./app-shell.css";

/**
 * Layout das páginas autenticadas. O proxy.ts já redireciona quem não tem sessão;
 * a leitura de dados de cada página volta a validar a sessão.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Providers>
      <a href="#conteudo" className="skip-link">
        Saltar para o conteúdo
      </a>
      <AppBackground />
      <SpotlightLayer />

      <header className="app-header">
        <Link href="/" className="app-header__mark" aria-label="RECOMP, ir para o Painel">
          <Wordmark />
        </Link>
        <div className="app-header__actions">
          <InstallApp />
          <ThemeToggle />
          <CommandPaletteTrigger />
          <AccountMenu />
        </div>
      </header>

      <Dock />
      <CommandPalette />
      <LoginReveal />

      <main id="conteudo" className="app-main" tabIndex={-1}>
        {children}
      </main>
    </Providers>
  );
}
