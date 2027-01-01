/**
 * Script em linha, no HTML do servidor, antes do conteúdo: liga a abertura em
 * <html data-launch> antes do primeiro paint, SEMPRE que a página é carregada
 * (cada vez que a app é aberta de raiz). Só não corre logo a seguir ao login
 * (esse tem a sua própria transição) nem com "reduzir movimento".
 * O regresso do segundo plano é tratado em launch.tsx.
 */
export const LAUNCH_BOOT = `(function(){var skip=false;try{skip=sessionStorage.getItem("recomp:entered")==="1"}catch(e){}try{if(!skip&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.launch=""}}catch(e){}})()`;
