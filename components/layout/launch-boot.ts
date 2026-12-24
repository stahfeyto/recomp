/** Marca de sessão: a abertura já correu (ou não é para correr) nesta sessão. */
export const LAUNCH_KEY = "recomp:launched";

/**
 * Script em linha, no HTML do servidor, antes do conteúdo: se a app acabou de ser
 * aberta nesta sessão, liga a abertura em <html data-launch> antes do primeiro
 * paint. Não corre logo a seguir ao login (esse tem a sua própria transição) nem
 * com "reduzir movimento".
 */
export const LAUNCH_BOOT = `try{var s=sessionStorage;if(!s.getItem("${LAUNCH_KEY}")&&s.getItem("recomp:entered")!=="1"&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.launch=""}s.setItem("${LAUNCH_KEY}","1")}catch(e){}`;
