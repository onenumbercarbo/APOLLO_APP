import { useState } from 'react';
import { Eye, EyeOff, Lock, Moon, Sun, User } from 'lucide-react';
import type { ThemeMode } from '../types/apollo';

const APOLLO_LOGO = `${import.meta.env.BASE_URL}apollo-logo.png`;

interface LoginPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLogin: (username: string, password: string) => { ok: boolean; error?: string };
}

export function LoginPage({
  theme,
  onToggleTheme,
  onLogin,
}: LoginPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        <p className="page-subtitle" style={{ marginBottom: 22, textAlign: 'center' }}>
          Informe seu usuário e senha para entrar.
        </p>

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
      </div>
    </div>
  );
}
