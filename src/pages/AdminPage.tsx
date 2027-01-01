import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudUpload,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Loader2,
  Moon,
  Pencil,
  RotateCcw,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { DEFAULT_APPS_SCRIPT_URL } from '../config';
import type { ActionResult, SyncStatus } from '../hooks/useApolloStore';
import {
  adminTestGeminiViaServer,
  buildServerUrlLink,
  pingAppsScript,
} from '../services/appsScriptService';
import { GEMINI_MODELS, testGeminiConnection } from '../services/geminiService';
import type {
  AdminSettings,
  ApolloState,
  AppUserAccount,
  ThemeMode,
  UserRole,
} from '../types/apollo';

interface AdminPageProps {
  state: ApolloState;
  admin: AdminSettings;
  currentUserId: string;
  isServerMode: boolean;
  serverUrl: string;
  sessionToken: string;
  syncStatus: SyncStatus;
  lastSyncAt: string | null;
  syncError: string | null;
  onUpdateAdmin: (patch: Partial<AdminSettings>) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onAddUser: (input: {
    name: string;
    username: string;
    password: string;
    role: UserRole;
  }) => Promise<ActionResult>;
  onToggleUserActive: (userId: string) => Promise<ActionResult>;
  onDeleteUser: (userId: string) => Promise<ActionResult>;
  onUpdateUser: (input: {
    userId: string;
    name: string;
    username: string;
    password?: string;
    role: UserRole;
  }) => Promise<ActionResult>;
  onForceSave: () => Promise<ActionResult>;
  onExport: () => string;
  onImport: (json: string) => boolean;
  onResetDemo: () => void;
  onToast: (message: string) => void;
}

export function AdminPage({
  state,
  admin,
  currentUserId,
  isServerMode,
  serverUrl,
  sessionToken,
  syncStatus,
  lastSyncAt,
  syncError,
  onUpdateAdmin,
  onSetTheme,
  onAddUser,
  onToggleUserActive,
  onDeleteUser,
  onUpdateUser,
  onForceSave,
  onExport,
  onImport,
  onResetDemo,
  onToast,
}: AdminPageProps) {
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const [gasBusy, setGasBusy] = useState<'ping' | 'push' | 'gemini' | null>(null);
  const [gasStatus, setGasStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const [newName, setNewName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('user');
  const [userBusy, setUserBusy] = useState(false);
  const [userError, setUserError] = useState<string | null>(null);

  const [editingUser, setEditingUser] = useState<AppUserAccount | null>(null);
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('user');
  const [showEditPass, setShowEditPass] = useState(false);
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const openEditUser = (u: AppUserAccount) => {
    setEditingUser(u);
    setEditName(u.name);
    setEditUsername(u.username);
    setEditPassword('');
    setEditRole(u.role);
    setShowEditPass(false);
    setEditError(null);
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditBusy(true);
    setEditError(null);
    const res = await onUpdateUser({
      userId: editingUser.id,
      name: editName,
      username: editUsername,
      password: editPassword,
      role: editRole,
    });
    setEditBusy(false);
    if (!res.ok) {
      setEditError(res.error || 'Erro ao atualizar usuário.');
      return;
    }
    onToast(`Cadastro de ${editName.trim()} atualizado!`);
    setEditingUser(null);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserBusy(true);
    setUserError(null);
    const res = await onAddUser({
      name: newName,
      username: newUsername,
      password: newPassword,
      role: newRole,
    });
    setUserBusy(false);
    if (!res.ok) {
      setUserError(res.error || 'Erro ao cadastrar usuário.');
      return;
    }
    setNewName('');
    setNewUsername('');
    setNewPassword('');
    setNewRole('user');
    onToast('Usuário cadastrado com sucesso!');
  };

  const handleTestDirect = async () => {
    setTesting(true);
    setTestResult(null);
    const result = await testGeminiConnection(admin.apiKey, admin.selectedModel);
    setTestResult(result);
    setTesting(false);
  };

  const handleGasPing = async () => {
    setGasBusy('ping');
    setGasStatus(null);
    try {
      const res = await pingAppsScript(serverUrl);
      const keyInfo = res.hasGeminiKey
        ? 'GEMINI_API_KEY ativa no servidor.'
        : 'Atenção: GEMINI_API_KEY ainda não foi configurada nas Propriedades do Script.';
      setGasStatus({ ok: true, message: `${res.message} ${keyInfo}` });
    } catch (err) {
      setGasStatus({
        ok: false,
        message: err instanceof Error ? err.message : 'Erro ao conectar ao Apps Script.',
      });
    } finally {
      setGasBusy(null);
    }
  };

  const handleGasTestGemini = async () => {
    if (!sessionToken) return;
    setGasBusy('gemini');
    setGasStatus(null);
    try {
      const res = await adminTestGeminiViaServer(serverUrl, sessionToken, admin.selectedModel);
      setGasStatus({ ok: true, message: res.message });
    } catch (err) {
      setGasStatus({
        ok: false,
        message: err instanceof Error ? err.message : 'Falha ao testar Gemini no servidor.',
      });
    } finally {
      setGasBusy(null);
    }
  };

  const handleGasPush = async () => {
    setGasBusy('push');
    setGasStatus(null);
    const res = await onForceSave();
    setGasBusy(null);
    if (res.ok) {
      setGasStatus({ ok: true, message: 'Seus dados foram salvos na nuvem agora!' });
      onToast('Dados salvos na nuvem!');
    } else {
      setGasStatus({ ok: false, message: res.error || 'Erro ao salvar na nuvem.' });
    }
  };

  const handleDownloadBackup = () => {
    const json = onExport();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apollo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Backup exportado com sucesso.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImport(String(reader.result || ''));
      onToast(ok ? 'Backup restaurado com sucesso!' : 'Arquivo JSON inválido.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin &amp; Configurações</h1>
          <p className="page-subtitle">
            Gerencie usuários, modelo da API Gemini, servidor na nuvem e aparência do Apollo.
          </p>
        </div>
      </div>

      {/* Gestão de Usuários */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} style={{ color: 'var(--accent)' }} />
              Usuários do App
            </h2>
            <p className="card-subtitle">
              {isServerMode
                ? 'Contas validadas no servidor com hash SHA-256. Usuários comuns acessam apenas os próprios treinos e não veem o Admin.'
                : 'Cadastre usuários locais (modo demo). Configure o Apps Script para acesso multi-aparelho seguro.'}
            </p>
          </div>
          <span className="tag tag-accent tabular">{state.users.length} usuário(s)</span>
        </div>

        <form onSubmit={handleCreateUser} className="form-stack" style={{ marginBottom: 18 }}>
          <div className="form-row-3">
            <div className="form-group">
              <label htmlFor="new-user-name" className="form-label">Nome</label>
              <input
                id="new-user-name"
                type="text"
                className="input"
                placeholder="Ex: Maria Souza"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="new-user-login" className="form-label">Usuário (login)</label>
              <input
                id="new-user-login"
                type="text"
                className="input"
                placeholder="Ex: maria"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="new-user-pass" className="form-label">Senha (mín. 4 caract.)</label>
              <input
                id="new-user-pass"
                type="password"
                className="input"
                placeholder="Defina uma senha"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
          </div>

          <div className="footer-action-group" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <label htmlFor="new-user-role" className="form-label" style={{ margin: 0 }}>Perfil:</label>
              <select
                id="new-user-role"
                className="select"
                style={{ width: 'auto', padding: '8px 12px' }}
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
              >
                <option value="user">Usuário (sem Admin)</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary btn-sm" disabled={userBusy}>
              {userBusy ? <Loader2 size={15} className="spin" /> : <UserPlus size={15} />}
              Adicionar Usuário
            </button>
          </div>

          {userError && (
            <div className="alert alert-danger">
              <span>{userError}</span>
            </div>
          )}
        </form>

        <div className="exercise-list">
          {state.users.map((u) => {
            const isCurrent = u.id === currentUserId;
            const hasPwd = u.hasPassword ?? Boolean(u.password);
            return (
              <div key={u.id} className="exercise-item">
                <div className="exercise-item-main">
                  <span className="user-avatar" style={{ width: 32, height: 32 }}>
                    {u.role === 'admin' ? <Shield size={15} /> : <User size={15} />}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div className="exercise-item-title">
                      {u.name} {isCurrent ? '(você)' : ''}
                    </div>
                    <div className="exercise-item-sub">
                      @{u.username} • {hasPwd ? 'Com senha' : 'Sem senha'} • {u.active ? 'Ativo' : 'Desativado'}
                    </div>
                  </div>
                </div>

                <div className="exercise-item-tags">
                  <span className={`tag ${u.role === 'admin' ? 'tag-accent' : ''}`}>
                    {u.role === 'admin' ? 'Admin' : 'Usuário'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openEditUser(u)}
                  >
                    <Pencil size={13} />
                    Editar
                  </button>
                  {!isCurrent && (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={async () => {
                          const r = await onToggleUserActive(u.id);
                          onToast(r.ok ? (u.active ? 'Usuário desativado.' : 'Usuário ativado.') : r.error || 'Erro');
                        }}
                      >
                        {u.active ? 'Desativar' : 'Ativar'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        aria-label={`Excluir ${u.name}`}
                        onClick={async () => {
                          const r = await onDeleteUser(u.id);
                          onToast(r.ok ? 'Usuário removido.' : r.error || 'Erro');
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="admin-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Seletor de Modelo Gemini */}
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Sparkles size={18} style={{ color: 'var(--accent)' }} />
                  Modelo da API Gemini
                </h2>
                <p className="card-subtitle">
                  Escolha o modelo usado na criação e recalibração dos treinos
                </p>
              </div>
            </div>

            <div className="model-option-list">
              {GEMINI_MODELS.map((model) => {
                const active = admin.selectedModel === model.id;
                return (
                  <button
                    key={model.id}
                    type="button"
                    id={`model-opt-${model.id}`}
                    className={`model-option ${active ? 'active' : ''}`}
                    onClick={() => {
                      onUpdateAdmin({ selectedModel: model.id });
                      onToast(`Modelo alterado para ${model.label}.`);
                    }}
                  >
                    <div className="model-option-top">
                      <span className="model-option-name">{model.label}</span>
                      <span className={`tag ${active ? 'tag-accent' : ''}`}>
                        {active ? 'Selecionado' : model.badge}
                      </span>
                    </div>
                    <p className="model-option-desc">{model.description}</p>
                    <div className="model-option-meta">
                      <span>ID: {model.id}</span>
                      <span>•</span>
                      <span>{model.cost}</span>
                      <span>•</span>
                      <span>{model.speed}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Aparência e Check-in */}
          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 14 }}>Aparência &amp; Preferências</h2>

            <div className="form-stack">
              <div className="form-group">
                <span className="form-label">Tema do aplicativo</span>
                <div className="segmented">
                  <button
                    type="button"
                    id="admin-theme-dark"
                    className={`segmented-btn ${admin.theme === 'dark' ? 'active' : ''}`}
                    onClick={() => onSetTheme('dark')}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                  >
                    <Moon size={15} />
                    Escuro
                  </button>
                  <button
                    type="button"
                    id="admin-theme-light"
                    className={`segmented-btn ${admin.theme === 'light' ? 'active' : ''}`}
                    onClick={() => onSetTheme('light')}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                  >
                    <Sun size={15} />
                    Claro
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="checkin-interval" className="form-label">
                  Frequência do lembrete de check-in opcional
                </label>
                <select
                  id="checkin-interval"
                  className="select"
                  value={admin.checkInIntervalDays}
                  onChange={(e) => onUpdateAdmin({ checkInIntervalDays: Number(e.target.value) })}
                >
                  <option value={7}>A cada 7 dias</option>
                  <option value={14}>A cada 14 dias (recomendado)</option>
                  <option value={30}>A cada 30 dias</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Google Apps Script (Servidor Seguro) */}
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Cloud size={18} style={{ color: 'var(--accent)' }} />
                  Servidor Google Apps Script
                </h2>
                <p className="card-subtitle">
                  Autenticação individual, Google Sheets e Gemini protegido no servidor
                </p>
              </div>
              <span className="tag tag-accent">
                {DEFAULT_APPS_SCRIPT_URL ? 'Fixo via GitHub' : isServerMode ? 'Conectado' : 'Offline'}
              </span>
            </div>

            {DEFAULT_APPS_SCRIPT_URL ? (
              <div className="alert alert-success" style={{ marginBottom: 12 }}>
                <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>
                  A URL pública do servidor já está embutida no site via{' '}
                  <code>VITE_APPS_SCRIPT_URL</code>. Qualquer usuário pode abrir o link normal e
                  entrar com usuário e senha sem configurar nada no aparelho.
                </span>
              </div>
            ) : (
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label htmlFor="gas-url" className="form-label">URL pública do Web App (/exec)</label>
                <input
                  id="gas-url"
                  type="url"
                  className="input"
                  placeholder="https://script.google.com/macros/s/.../exec"
                  value={admin.appsScriptUrl}
                  onChange={(e) => onUpdateAdmin({ appsScriptUrl: e.target.value })}
                />
                <span className="input-prev">
                  Dica: defina <code>VITE_APPS_SCRIPT_URL</code> nas Variables do GitHub Actions para deixar salvo para todos os usuários.
                </span>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleGasPing}
                disabled={gasBusy !== null || !serverUrl}
              >
                {gasBusy === 'ping' ? <Loader2 size={14} className="spin" /> : <CheckCircle2 size={14} />}
                Testar servidor
              </button>
              {isServerMode && sessionToken && (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleGasTestGemini}
                    disabled={gasBusy !== null}
                  >
                    {gasBusy === 'gemini' ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />}
                    Testar Gemini
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleGasPush}
                    disabled={gasBusy !== null}
                  >
                    {gasBusy === 'push' ? <Loader2 size={14} className="spin" /> : <CloudUpload size={14} />}
                    Salvar agora
                  </button>
                </>
              )}
              {serverUrl && !DEFAULT_APPS_SCRIPT_URL && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={async () => {
                    const link = buildServerUrlLink(serverUrl);
                    try {
                      await navigator.clipboard.writeText(link);
                      onToast('Link do servidor copiado (sem senhas nem tokens)!');
                    } catch {
                      window.prompt('Copie este link seguro:', link);
                    }
                  }}
                >
                  <Link2 size={14} />
                  Link público do app
                </button>
              )}
            </div>

            {isServerMode && (
              <div style={{ marginTop: 10, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                <strong>Sync automático:</strong>{' '}
                {syncStatus === 'syncing'
                  ? 'Salvando no servidor...'
                  : syncStatus === 'synced' && lastSyncAt
                    ? `Sincronizado às ${new Date(lastSyncAt).toLocaleTimeString('pt-BR')}.`
                    : syncStatus === 'error'
                      ? `Erro: ${syncError || 'verifique o servidor.'}`
                      : 'Ativo (salva automaticamente ao editar).'}
              </div>
            )}

            {gasStatus && (
              <div
                className={`alert ${gasStatus.ok ? 'alert-success' : 'alert-danger'}`}
                style={{ marginTop: 12 }}
              >
                <span>{gasStatus.message}</span>
              </div>
            )}
          </div>

          {/* Chave da API Direta (apenas fallback local) */}
          {!isServerMode && (
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <KeyRound size={18} style={{ color: 'var(--teal)' }} />
                    Chave Gemini Local (Opcional)
                  </h2>
                  <p className="card-subtitle">Usada apenas no modo offline sem Apps Script</p>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="gemini-api-key" className="form-label">API Key</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    id="gemini-api-key"
                    type={showKey ? 'text' : 'password'}
                    className="input"
                    placeholder="AIzaSy..."
                    value={admin.apiKey}
                    onChange={(e) => onUpdateAdmin({ apiKey: e.target.value })}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowKey((s) => !s)}
                    aria-label={showKey ? 'Ocultar chave' : 'Mostrar chave'}
                  >
                    {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleTestDirect}
                  disabled={testing}
                >
                  {testing ? <Loader2 size={14} className="spin" /> : <CheckCircle2 size={14} />}
                  Testar chave local
                </button>
              </div>

              {testResult && (
                <div
                  className={`alert ${testResult.ok ? 'alert-success' : 'alert-danger'}`}
                  style={{ marginTop: 12 }}
                >
                  <span>{testResult.message}</span>
                </div>
              )}
            </div>
          )}

          {/* Backup Local */}
          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 6 }}>Backup dos seus dados</h2>
            <p className="card-subtitle" style={{ marginBottom: 14 }}>
              Exporte ou importe apenas os seus treinos, métricas e check-ins em JSON.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadBackup}>
                <Download size={14} />
                Exportar JSON
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fileRef.current?.click()}
              >
                <Upload size={14} />
                Importar JSON
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  onResetDemo();
                  onToast('Seus dados foram restaurados para o padrão.');
                }}
              >
                <RotateCcw size={14} />
                Restaurar Demo
              </button>
            </div>
          </div>
        </div>
      </div>

      {editingUser && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-user-modal-title"
          onClick={() => setEditingUser(null)}
        >
          <form
            className="modal-card"
            onSubmit={handleSaveEditUser}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2 id="edit-user-modal-title" className="modal-title">
                  Editar Cadastro
                </h2>
                <p className="card-subtitle">
                  Altere o nome, usuário de login, senha ou perfil de {editingUser.name}.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setEditingUser(null)}
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <div className="form-stack">
              <div className="form-group">
                <label htmlFor="edit-user-name" className="form-label">Nome</label>
                <input
                  id="edit-user-name"
                  type="text"
                  className="input"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="edit-user-login" className="form-label">Usuário (login)</label>
                <input
                  id="edit-user-login"
                  type="text"
                  className="input"
                  autoComplete="off"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="edit-user-password" className="form-label">
                  Nova senha (opcional)
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    id="edit-user-password"
                    type={showEditPass ? 'text' : 'password'}
                    className="input"
                    autoComplete="new-password"
                    placeholder="Deixe em branco para manter a senha atual"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowEditPass((s) => !s)}
                    aria-label={showEditPass ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showEditPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <span className="input-prev">Mínimo de 4 caracteres ao definir uma nova senha.</span>
              </div>

              <div className="form-group">
                <label htmlFor="edit-user-role" className="form-label">Perfil de acesso</label>
                <select
                  id="edit-user-role"
                  className="select"
                  value={editRole}
                  disabled={editingUser.id === currentUserId}
                  onChange={(e) => setEditRole(e.target.value as UserRole)}
                >
                  <option value="user">Usuário (sem Admin)</option>
                  <option value="admin">Admin</option>
                </select>
                {editingUser.id === currentUserId && (
                  <span className="input-prev">Você não pode remover seu próprio acesso Admin.</span>
                )}
              </div>

              {editError && (
                <div className="alert alert-danger">
                  <span>{editError}</span>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEditingUser(null)}
              >
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" disabled={editBusy}>
                {editBusy ? <Loader2 size={15} className="spin" /> : null}
                Salvar alterações
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
