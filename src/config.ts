/**
 * URL pública do Web App do Google Apps Script (/exec).
 * Não é um segredo: a segurança é feita por autenticação individual
 * (usuário + senha com hash SHA-256 e sessão de 2h) dentro do próprio Code.gs.
 *
 * Defina no GitHub em:
 * Settings -> Secrets and variables -> Actions -> Variables -> VITE_APPS_SCRIPT_URL
 */
export const DEFAULT_APPS_SCRIPT_URL: string =
  (import.meta.env.VITE_APPS_SCRIPT_URL as string | undefined)?.trim() || '';
