/**
 * Há alguma coisa a meio no ecrã que uma interrupção estragava? (um diálogo ou
 * folha aberta, ou um campo a ser escrito). Usado antes de recarregar a página
 * para uma versão nova e antes de repetir a animação de abertura.
 */
export function isMidInteraction(): boolean {
  if (document.querySelector("dialog[open], .lmodal")) return true;
  const el = document.activeElement;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
}
