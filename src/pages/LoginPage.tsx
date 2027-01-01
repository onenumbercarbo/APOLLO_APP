import { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Moon,
  Sun,
  User,
} from 'lucide-react';
import type { SyncStatus } from '../hooks/useApolloStore';
import type { ThemeMode } from '../types/apollo';

const APOLLO_LOGO = `${import.meta.env.BASE_URL}apollo-logo.png`;

interface LoginPageProps {
  theme: ThemeMode;
  appsScriptUrl: string;
  appsScriptToken: string;
  syncStatus: SyncStatus;
  syncError: string | null;
  onToggleTheme: () => void;
  onLogin: (username: string, password: string) => { ok: boolean; error?: string };
  onSyncPull: (
    overrideUrl?: string,
    overrideToken?: string,
  ) => Promise<
    | { ok: true; hasData: boolean; updatedAt?: string }
    | { ok: false; message: string }
  >;
}

export function LoginPage({
  theme,
  appsScriptUrl,
  appsScriptToken,
  syncStatus,
  syncError,
  onToggleTheme,
  onLogin,
  onSyncPull,
}: LoginPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [cloudOpen, setCloudOpen] = useState(false);
  const [urlInput, setUrlInput] = useState(appsScriptUrl);
  const [tokenInput, setTokenInput] = useState(appsScriptToken);
  const [cloudMsg, setCloudMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onLogin(username, password);
    if (!res.ok) {
      setError(res.error || 'Usuário ou senha inválidos.');
    } else {
      setError(null);
      setPassword('');
    }
  };

  const handleCloudConnect = async () => {
    setCloudMsg(null);
    const res = await onSyncPull(urlInput, tokenInput);
    if (res.ok) {
      setCloudMsg({
        ok: true,
        text: res.hasData
          ? 'Dados e usuários sincronizados da nuvem! Agora você pode entrar.'
          : 'Conectado ao servidor, mas ainda não há dados salvos na planilha.',
      });
    } else {
      setCloudMsg({ ok: false, text: res.message });
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 20,
        background: 'var(--bg-app)',
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 420, padding: 28, position: 'relative' }}>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onToggleTheme}
          aria-label="Alternar tema"
          style={{ position: 'absolute', top: 18, right: 18 }}
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18 }}>
          <div
            style={{
              background: '#ffffff',
              borderRadius: 16,
              padding: '8px 16px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 18px rgba(0,0,0,0.12)',
            }}
          >
            <img
              src={APOLLO_LOGO}
              alt="Apollo"
              style={{ width: 132, height: 132, objectFit: 'contain' }}
            />
          </div>
        </div>

        <h1 className="page-title" style={{ fontSize: '1.35rem', marginBottom: 4, textAlign: 'center' }}>
          Acesso ao Apollo
        </h1>
        <p className="page-subtitle" style={{ marginBottom: 18, textAlign: 'center' }}>
          Informe seu usuário e senha para entrar.
        </p>

        {appsScriptUrl.trim() && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              marginBottom: 14,
            }}
          >
            <span
              className={`tag ${
                syncStatus === 'synced'
                  ? 'tag-accent'
                  : syncStatus === 'error'
                    ? ''
                    : 'tag-teal'
              }`}
              style={
                syncStatus === 'error'
                  ? { color: 'var(--danger)', borderColor: 'rgba(248,113,113,0.4)' }
                  : undefined
              }
            >
              {syncStatus === 'syncing' ? (
                <Loader2 size={12} className="spin" />
              ) : syncStatus === 'synced' ? (
                <CheckCircle2 size={12} />
              ) : (
                <Cloud size={12} />
              )}
              {syncStatus === 'syncing'
                ? 'Sincronizando dados...'
                : syncStatus === 'synced'
                  ? 'Nuvem sincronizada'
                  : syncStatus === 'error'
                    ? syncError || 'Erro ao sincronizar'
                    : 'Nuvem conectada'}
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-group">
            <label htmlFor="login-username" className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <User size={13} />
              Usuário
            </label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              className="input"
              placeholder="Digite seu usuário"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setError(null);
              }}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Lock size={13} />
              Senha
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="login-password"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                className="input"
                placeholder="Digite sua senha"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                required
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowPass((s) => !s)}
                aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="alert alert-danger">
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg btn-full">
            Entrar
          </button>
        </form>

        <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-full"
            onClick={() => setCloudOpen((o) => !o)}
          >
            <Cloud size={14} />
            {appsScriptUrl.trim()
              ? 'Reconfigurar servidor na nuvem'
              : 'Sincronizar dados de outro aparelho'}
          </button>

          {cloudOpen && (
            <div className="form-stack" style={{ marginTop: 12 }}>
              <div className="form-group">
                <label htmlFor="login-gas-url" className="form-label">
                  URL do Web App (/exec)
                </label>
                <input
                  id="login-gas-url"
                  type="url"
                  className="input"
                  placeholder="https://script.google.com/macros/s/.../exec"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="login-gas-token" className="form-label">
                  Token de acesso (opcional)
                </label>
                <input
                  id="login-gas-token"
                  type="password"
                  className="input"
                  placeholder="APP_TOKEN"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm btn-full"
                onClick={handleCloudConnect}
                disabled={syncStatus === 'syncing' || !urlInput.trim()}
              >
                {syncStatus === 'syncing' ? (
                  <Loader2 size={14} className="spin" />
                ) : (
                  <Cloud size={14} />
                )}
                Conectar e baixar dados
              </button>
              {cloudMsg && (
                <div className={`alert ${cloudMsg.ok ? 'alert-success' : 'alert-danger'}`}>
                  <span>{cloudMsg.text}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
