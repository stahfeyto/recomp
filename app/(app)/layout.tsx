import Link from "next/link";
import { Wordmark } from "@/components/brand/mark";
import { AccountMenu } from "@/components/layout/account-menu";
import { CommandPalette, CommandPaletteTrigger } from "@/components/layout/command-palette";
import { AppNav } from "@/components/layout/app-nav";
import { InstallApp } from "@/components/layout/install-app";
import { Launch } from "@/components/layout/launch";
import { LAUNCH_BOOT } from "@/components/layout/launch-boot";
import { LoginReveal } from "@/components/layout/login-reveal";
import { Providers } from "@/components/layout/providers";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { VersionWatch } from "@/components/layout/version-watch";
import "./app-shell.css";

/**
 * Layout das páginas autenticadas. O proxy.ts já redireciona quem não tem sessão;
 * a leitura de dados de cada página volta a validar a sessão.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Providers>
      {/* Abertura da app: decidida antes do primeiro paint (ver launch-boot.ts). */}
      <script dangerouslySetInnerHTML={{ __html: LAUNCH_BOOT }} />
      <Launch />
      <a href="#conteudo" className="skip-link">
        Saltar para o conteúdo
      </a>

      <header className="app-header">
        <Link href="/" className="app-header__mark" aria-label="RECOMP, ir para o Painel">
          <Wordmark />
        </Link>
        <div className="app-header__actions lg">
          <InstallApp />
          <ThemeToggle />
          <CommandPaletteTrigger />
          <AccountMenu />
        </div>
      </header>

      <AppNav />
      <CommandPalette />
      <LoginReveal />
      <VersionWatch />

      <main id="conteudo" className="app-main" tabIndex={-1}>
        {children}
      </main>
    </Providers>
  );
}
