import { useRef, useState } from 'react';
import {
  CheckCircle2,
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
import { GEMINI_MODELS, testGeminiConnection } from '../services/geminiService';
import type { AdminSettings, ThemeMode } from '../types/apollo';

interface AdminPageProps {
  admin: AdminSettings;
  onUpdateAdmin: (patch: Partial<AdminSettings>) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onExport: () => string;
  onImport: (json: string) => boolean;
  onResetDemo: () => void;
  onToast: (message: string) => void;
}

export function AdminPage({
  admin,
  onUpdateAdmin,
  onSetTheme,
  onExport,
  onImport,
  onResetDemo,
  onToast,
}: AdminPageProps) {
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const result = await testGeminiConnection(admin.apiKey, admin.selectedModel);
    setTestResult(result);
    setTesting(false);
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
    onToast('Backup exportado com sucesso (chave API omitida por segurança).');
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
            Gerencie o modelo da API Gemini, chave de acesso, aparência e preferências do Apollo.
          </p>
        </div>
      </div>

      <div className="admin-grid">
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

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Chave da API */}
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <KeyRound size={18} style={{ color: 'var(--teal)' }} />
                  Chave da API Gemini
                </h2>
                <p className="card-subtitle">Salva apenas localmente no seu navegador</p>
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
                className="btn btn-primary btn-sm"
                onClick={handleTest}
                disabled={testing}
              >
                {testing ? <Loader2 size={14} className="spin" /> : <CheckCircle2 size={14} />}
                Testar conexão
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
                  Limpar chave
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

            <div className="alert alert-warning" style={{ marginTop: 14 }}>
              <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>
                Por segurança no GitHub Pages, sua chave <strong>nunca</strong> é enviada ao
                repositório. Ela fica armazenada somente no <code>localStorage</code> deste dispositivo.
              </span>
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

          {/* Backup e Dados */}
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
