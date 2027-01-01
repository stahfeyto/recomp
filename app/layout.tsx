import type { Metadata, Viewport } from "next";
import { Google_Sans_Flex } from "next/font/google";
import "./globals.css";

// Uma só família variável (Google Sans Flex, a do Material 3 Expressive): o eixo
// ROND arredonda os terminais nos títulos e nos números grandes.
const flex = Google_Sans_Flex({
  variable: "--font-flex",
  subsets: ["latin"],
  axes: ["ROND", "opsz"],
});

export const metadata: Metadata = {
  title: "RECOMP",
  description: "Tracker pessoal de recomposição corporal.",
  robots: { index: false, follow: false },
  applicationName: "RECOMP",
  icons: {
    // "?v=" muda quando o ícone muda: os browsers guardam o favicon por endereço e,
    // sem isto, continuavam a mostrar o antigo.
    icon: [{ url: "/icon.svg?v=2", type: "image/svg+xml" }],
    apple: [{ url: "/apple-touch-icon.png?v=2", sizes: "180x180" }],
  },
  // Aberta a partir do ecrã principal do iPhone: ecrã inteiro, barra de estado escura.
  appleWebApp: { capable: true, title: "RECOMP", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
  // A página ocupa o ecrã inteiro do telemóvel, incluindo a zona do relógio e a da
  // barra de baixo (sem isto ficavam duas faixas brancas, bem visíveis na animação de
  // abertura). O cabeçalho, a navegação e as folhas já deixam essa margem com
  // env(safe-area-inset-*).
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-PT"
      className={`${flex.variable} h-full antialiased`}
      // O script abaixo pode pôr data-theme antes da hidratação; não é um erro.
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        {/* Tema guardado (claro por defeito), aplicado antes do primeiro paint para não piscar. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var t=localStorage.getItem("recomp-theme");if(t==="dark"){document.documentElement.dataset.theme="dark";var m=document.querySelector(\'meta[name="theme-color"]\');if(m)m.setAttribute("content","#0c0b11")}}catch(e){}',
          }}
        />
        {children}
      </body>
    </html>
  );
}
