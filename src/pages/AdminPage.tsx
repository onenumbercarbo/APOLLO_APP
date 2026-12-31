import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
} from 'lucide-react';
import {
  loadStateFromAppsScript,
  pingAppsScript,
  saveStateToAppsScript,
} from '../services/appsScriptService';
import { GEMINI_MODELS, testGeminiConnection } from '../services/geminiService';
import type { AdminSettings, ApolloState, ThemeMode } from '../types/apollo';

interface AdminPageProps {
  state: ApolloState;
  admin: AdminSettings;
  onUpdateAdmin: (patch: Partial<AdminSettings>) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onExport: () => string;
  onImport: (json: string) => boolean;
  onReplaceSyncedState: (remote: Partial<ApolloState>) => void;
  onResetDemo: () => void;
  onToast: (message: string) => void;
}

export function AdminPage({
  state,
  admin,
  onUpdateAdmin,
  onSetTheme,
  onExport,
  onImport,
  onReplaceSyncedState,
  onResetDemo,
  onToast,
}: AdminPageProps) {
  const [showKey, setShowKey] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const [gasBusy, setGasBusy] = useState<'ping' | 'push' | 'pull' | null>(null);
  const [gasStatus, setGasStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleTest = async () => {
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
      const res = await pingAppsScript(admin.appsScriptUrl, admin.appsScriptToken);
      const keyInfo = res.hasGeminiKey
        ? 'GEMINI_API_KEY detectada no servidor.'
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

  const handleGasPush = async () => {
    setGasBusy('push');
    setGasStatus(null);
    try {
      const res = await saveStateToAppsScript(
        admin.appsScriptUrl,
        admin.appsScriptToken,
        state,
      );
      setGasStatus({
        ok: true,
        message: `Dados sincronizados no Google Sheets em ${new Date(res.updatedAt).toLocaleTimeString('pt-BR')}.`,
      });
      onToast('Dados enviados para o Google Sheets!');
    } catch (err) {
      setGasStatus({
        ok: false,
        message: err instanceof Error ? err.message : 'Erro ao salvar na nuvem.',
      });
    } finally {
      setGasBusy(null);
    }
  };

  const handleGasPull = async () => {
    setGasBusy('pull');
    setGasStatus(null);
    try {
      const res = await loadStateFromAppsScript(admin.appsScriptUrl, admin.appsScriptToken);
      if (!res.state) {
        setGasStatus({ ok: false, message: 'Nenhum dado salvo ainda na planilha.' });
      } else {
        onReplaceSyncedState(res.state);
        setGasStatus({ ok: true, message: 'Dados carregados da nuvem com sucesso!' });
        onToast('Dados sincronizados do Google Sheets!');
      }
    } catch (err) {
      setGasStatus({
        ok: false,
        message: err instanceof Error ? err.message : 'Erro ao baixar dados da nuvem.',
      });
    } finally {
      setGasBusy(null);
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
    onToast('Backup exportado com sucesso (chaves omitidas por segurança).');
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
            Gerencie o modelo da API Gemini, o back-end Google Apps Script, aparência e backups.
          </p>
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
          {/* Google Apps Script (Recomendado) */}
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Cloud size={18} style={{ color: 'var(--accent)' }} />
                  Google Apps Script (Nuvem &amp; IA Segura)
                </h2>
                <p className="card-subtitle">
                  Sincroniza com Google Sheets e protege sua chave Gemini no servidor
                </p>
              </div>
              <span className="tag tag-accent">Recomendado</span>
            </div>

            <div className="form-stack">
              <div className="form-group">
                <label htmlFor="gas-url" className="form-label">URL do Web App (/exec)</label>
                <input
                  id="gas-url"
                  type="url"
                  className="input"
                  placeholder="https://script.google.com/macros/s/.../exec"
                  value={admin.appsScriptUrl}
                  onChange={(e) => onUpdateAdmin({ appsScriptUrl: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label htmlFor="gas-token" className="form-label">Token de acesso (APP_TOKEN opcional)</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    id="gas-token"
                    type={showToken ? 'text' : 'password'}
                    className="input"
                    placeholder="Mesmo valor configurado no Script"
                    value={admin.appsScriptToken}
                    onChange={(e) => onUpdateAdmin({ appsScriptToken: e.target.value })}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowToken((s) => !s)}
                    aria-label={showToken ? 'Ocultar token' : 'Mostrar token'}
                  >
                    {showToken ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleGasPing}
                disabled={gasBusy !== null}
              >
                {gasBusy === 'ping' ? <Loader2 size={14} className="spin" /> : <CheckCircle2 size={14} />}
                Testar conexão
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleGasPush}
                disabled={gasBusy !== null}
              >
                {gasBusy === 'push' ? <Loader2 size={14} className="spin" /> : <CloudUpload size={14} />}
                Enviar para nuvem
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleGasPull}
                disabled={gasBusy !== null}
              >
                {gasBusy === 'pull' ? <Loader2 size={14} className="spin" /> : <CloudDownload size={14} />}
                Baixar da nuvem
              </button>
            </div>

            {gasStatus && (
              <div
                className={`alert ${gasStatus.ok ? 'alert-success' : 'alert-danger'}`}
                style={{ marginTop: 12 }}
              >
                <span>{gasStatus.message}</span>
              </div>
            )}

            <div className="alert alert-info" style={{ marginTop: 12 }}>
              <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>
                Use o código pronto em <code>apps-script/Code.gs</code> no repositório. Quando
                configurado, o Apollo gera os treinos pelo Apps Script sem expor sua chave no navegador.
              </span>
            </div>
          </div>

          {/* Chave da API Direta (Opcional) */}
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <KeyRound size={18} style={{ color: 'var(--teal)' }} />
                  Chave Gemini Direta (Opcional)
                </h2>
                <p className="card-subtitle">Usada apenas se o Apps Script não estiver preenchido</p>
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
                onClick={handleTest}
                disabled={testing}
              >
                {testing ? <Loader2 size={14} className="spin" /> : <CheckCircle2 size={14} />}
                Testar chave direta
              </button>
              {admin.apiKey && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    onUpdateAdmin({ apiKey: '' });
                    setTestResult(null);
                  }}
                >
                  Limpar
                </button>
              )}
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

          {/* Backup Local */}
          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 6 }}>Dados &amp; Backup Local</h2>
            <p className="card-subtitle" style={{ marginBottom: 14 }}>
              Exporte seus treinos e check-ins ou restaure os dados de demonstração.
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
                  onToast('Dados de demonstração restaurados.');
                }}
              >
                <RotateCcw size={14} />
                Restaurar Demo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
