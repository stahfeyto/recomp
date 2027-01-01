/**
 * A versão publicada (gerada no build). A app compara-a com a sua para saber se
 * há uma versão nova (components/layout/version-watch.tsx). O nome acaba em
 * ".json" para ficar fora da verificação de sessão do proxy.ts, como os ícones.
 */
export function GET() {
  return Response.json(
    { v: process.env.BUILD_VERSION ?? "" },
    { headers: { "Cache-Control": "public, max-age=0, must-revalidate" } },
  );
}
