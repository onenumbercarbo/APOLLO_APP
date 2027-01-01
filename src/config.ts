/**
 * Endereço público do servidor (Apps Script, terminado em /exec).
 * Não é segredo: o acesso é protegido por login dentro do Code.gs.
 *
 * Defina no GitHub em:
 * Settings > Secrets and variables > Actions > Variables > VITE_APPS_SCRIPT_URL
 */
export const DEFAULT_SERVER_URL: string = normalizeServerUrl(
  (import.meta.env.VITE_APPS_SCRIPT_URL as string | undefined) ?? '',
);

/** Aceita somente endereços do Google Apps Script. Qualquer outro vira ''. */
export function normalizeServerUrl(raw: string): string {
  const url = raw.trim();
  return /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(url)
    ? url
    : '';
}
