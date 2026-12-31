import { useState } from 'react';
import { Lock, Moon, Shield, Sun, User } from 'lucide-react';
import type { AppUserAccount, ThemeMode } from '../types/apollo';

const APOLLO_LOGO = `${import.meta.env.BASE_URL}apollo-logo.png`;

interface LoginPageProps {
  users: AppUserAccount[];
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLogin: (userId: string, password: string) => { ok: boolean; error?: string };
}

export function LoginPage({
  users,
  theme,
  onToggleTheme,
  onLogin,
}: LoginPageProps) {
  const activeUsers = users.filter((u) => u.active);
  const [selectedId, setSelectedId] = useState<string>(activeUsers[0]?.id ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const selectedUser = activeUsers.find((u) => u.id === selectedId) ?? activeUsers[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    const res = onLogin(selectedUser.id, password);
    if (!res.ok) {
      setError(res.error || 'Não foi possível entrar.');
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
      <div className="card" style={{ width: '100%', maxWidth: 440, padding: 28, position: 'relative' }}>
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
              style={{ width: 140, height: 140, objectFit: 'contain' }}
            />
          </div>
        </div>

        <h1 className="page-title" style={{ fontSize: '1.35rem', marginBottom: 4 }}>
          Entrar no Apollo
        </h1>
        <p className="page-subtitle" style={{ marginBottom: 20 }}>
          Escolha seu usuário para acessar seus treinos e evolução.
        </p>

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="model-option-list">
            {activeUsers.map((u) => {
              const isSelected = selectedUser?.id === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  className={`model-option ${isSelected ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedId(u.id);
                    setPassword('');
                    setError(null);
                  }}
                >
                  <div className="model-option-top" style={{ marginBottom: 0 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span
                        className="user-avatar"
                        style={{ width: 32, height: 32, fontSize: '0.8rem' }}
                      >
                        {u.role === 'admin' ? <Shield size={15} /> : <User size={15} />}
                      </span>
                      <span style={{ textAlign: 'left' }}>
                        <div className="model-option-name">{u.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          @{u.username}
                        </div>
                      </span>
                    </span>
                    <span className={`tag ${u.role === 'admin' ? 'tag-accent' : ''}`}>
                      {u.role === 'admin' ? 'Admin' : 'Usuário'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedUser?.password && (
            <div className="form-group">
              <label htmlFor="login-password" className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Lock size={13} />
                Senha de {selectedUser.name}
              </label>
              <input
                id="login-password"
                type="password"
                className="input"
                placeholder="Digite sua senha"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
              />
            </div>
          )}

          {error && (
            <div className="alert alert-danger">
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg btn-full">
            Entrar como {selectedUser?.name?.split(' ')[0] ?? 'Usuário'}
          </button>
        </form>
      </div>
    </div>
  );
}
