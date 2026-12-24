import { ImageResponse } from "next/og";

/**
 * Ícone da app (PWA / ecrã principal): a marca (as duas curvas da cintura) a branco
 * sobre azul. O desenho fica na zona segura (~60% central), por isso
 * serve também como ícone "maskable".
 */
export function appIcon(size: number): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(150deg, #5B8FF8 0%, #3C75F4 50%, #2456D6 100%)",
      }}
    >
      <svg width={size} height={size} viewBox="0 0 64 64">
        <path d="M16 15C26 24 27 36 22 49" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
        <path d="M48 15C38 24 37 36 42 49" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
      </svg>
    </div>,
    { width: size, height: size },
  );
}
