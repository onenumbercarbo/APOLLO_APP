import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Download, KeyRound, Lock, LogOut, Monitor, Settings, Smartphone, Trash2, Upload, User } from 'lucide-react';
import { ConfirmDialog, Dialog, ErrorText, Field, NewPasswordForm, Segmented, SubmitButton } from '../components/ui';
import { PersonalDialog } from '../components/PersonalDialog';
import type { ApolloStore } from '../hooks/useApolloStore';
import { testGeminiConnection } from '../services/geminiService';
import type { DeviceSession } from '../types/apollo';
import { dateTime, daysAgo, hasBodyData } from '../utils';

interface AccountPageProps {
  store: ApolloStore;
  onOpenAdmin: () => void;
  onLogout: () => void;
  onToast: (text: string) => void;
}

function Row({ icon: Icon, title, text, danger, onClick }: {
  icon: typeof Lock;
  title: string;
  text?: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <li>
      <button type="button" className={`list-row ${danger ? 'danger' : ''}`} onClick={onClick}>
        <Icon size={22} aria-hidden="true" />
        <span className="grow">
          <strong>{title}</strong>
          {text && <span className="muted small block">{text}</span>}
        </span>
        <ChevronRight size={18} className="muted" aria-hidden="true" />
      </button>
    </li>
  );
}

export function AccountPage({ store, onOpenAdmin, onLogout, onToast }: AccountPageProps) {
  const user = store.currentUser!;
  const [dialog, setDialog] = useState<'password' | 'delete' | 'ai' | 'personal' | null>(null);
  const [importing, setImporting] = useState('');
  const [moving, setMoving] = useState<{ id: string; name: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const close = () => setDialog(null);
  const initials = user.name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || 'A';

  const download = () => {
    const url = URL.createObjectURL(new Blob([store.exportData()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `apollo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page page-narrow">
      <header className="account-head">
        <span className="avatar" aria-hidden="true">{initials}</span>
        <div>
          <h1 className="title-lg">{user.name}</h1>
          <p className="muted">{store.isServerMode ? `Usuário: ${user.username}` : 'Sem conta, dados só neste aparelho'}</p>
        </div>
      </header>

      {store.isAdmin && (
        <ul className="list mobile-only">
          <Row icon={Settings} title="Administração" text="Pessoas, segurança e IA" onClick={onOpenAdmin} />
        </ul>
      )}

      {store.isServerMode && (
        <section>
          <h2 className="title-md">Segurança</h2>
          <ul className="list">
            <Row icon={Lock} title="Trocar minha senha" text={user.passwordChangedAt ? `Alterada ${daysAgo(user.passwordChangedAt)}` : undefined} onClick={() => setDialog('password')} />
            <Devices store={store} />
          </ul>
        </section>
      )}

      <section>
        <h2 className="title-md">Meus dados</h2>
        <ul className="list">
          {store.space && hasBodyData(store.space.profile) && (
            <Row icon={User} title="Altura, peso, idade e sexo" text="Corrigir sem gerar outro treino" onClick={() => setDialog('personal')} />
          )}
          <Row icon={Download} title="Baixar uma cópia" text="Treinos, cargas e check-ins" onClick={download} />
          <Row icon={Upload} title="Restaurar uma cópia" text="Substitui os dados atuais" onClick={() => fileRef.current?.click()} />
          {store.isServerMode && store.localProfiles.map((p) => (
            <Row key={p.id} icon={Smartphone} title={`Trazer os dados de ${p.name}`} text="Estão só neste aparelho, fora da sua conta" onClick={() => setMoving(p)} />
          ))}
          <Row icon={Trash2} danger title="Excluir meus dados" text="Apaga treinos e medidas, sem volta" onClick={() => setDialog('delete')} />
        </ul>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) setImporting(await file.text());
          }}
        />
      </section>

      <section className="stack-sm">
        <h2 className="title-md">Aparência</h2>
        <Segmented label="Aparência" value={store.theme} onChange={store.setTheme} options={[{ id: 'system', label: 'Automática' }, { id: 'dark', label: 'Escura' }, { id: 'light', label: 'Clara' }]} />
      </section>

      {!store.isServerMode && (
        <section>
          <h2 className="title-md">Inteligência artificial</h2>
          <ul className="list">
            <Row icon={KeyRound} title="Chave do Gemini" text={store.localApiKey ? 'Configurada neste aparelho' : 'Opcional, para gerar treinos com IA'} onClick={() => setDialog('ai')} />
          </ul>
        </section>
      )}

      <button type="button" className="btn btn-secondary" onClick={onLogout}>
        <LogOut size={20} aria-hidden="true" />
        Sair
      </button>

      {dialog === 'personal' && store.space && (
        <PersonalDialog
          profile={store.space.profile}
          onClose={close}
          onSave={(patch) => {
            store.correctProfile(patch);
            close();
            onToast('Dados corrigidos.');
          }}
        />
      )}
      {dialog === 'password' && (
        <Dialog title="Trocar minha senha" onClose={close}>
          <NewPasswordForm
            username={user.username}
            askCurrent
            submitLabel="Salvar nova senha"
            onSubmit={async (next, current) => {
              const res = await store.changePassword(next, current);
              if (!res.ok) return res.error;
              close();
              onToast('Senha alterada.');
            }}
          />
        </Dialog>
      )}
      {dialog === 'delete' && <DeleteDataDialog store={store} onClose={close} onDone={() => { close(); onToast('Seus dados foram excluídos.'); }} />}
      {dialog === 'ai' && <LocalKeyDialog store={store} onClose={close} />}
      {importing && (
        <ConfirmDialog
          title="Restaurar esta cópia?"
          text="Os treinos, cargas e check-ins atuais serão substituídos pelos do arquivo."
          action="Restaurar"
          onClose={() => setImporting('')}
          onConfirm={() => onToast(store.importData(importing) ? 'Cópia restaurada.' : 'Esse arquivo não é uma cópia válida do Apollo.')}
        />
      )}
      {moving && (
        <ConfirmDialog
          title={`Trazer os dados de ${moving.name}?`}
          text="Eles substituirão os dados atuais da sua conta e serão removidos deste aparelho depois de salvos."
          action="Trazer dados"
          onClose={() => setMoving(null)}
          onConfirm={async () => {
            const res = await store.moveLocalToAccount(moving.id);
            onToast(res.ok ? 'Dados salvos na sua conta.' : res.error ?? 'Não foi possível concluir.');
          }}
        />
      )}
    </div>
  );
}

function Devices({ store }: { store: ApolloStore }) {
  const { api, handleServerError } = store;
  const [sessions, setSessions] = useState<DeviceSession[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    api?.listSessions().then(
      (list) => alive && setSessions(list),
      (err) => alive && setError(handleServerError(err)),
    );
    return () => {
      alive = false;
    };
  }, [api, handleServerError]);

  if (error) return <li className="list-row"><ErrorText>{error}</ErrorText></li>;
  if (!sessions) return <li className="list-row muted">Carregando aparelhos</li>;
  return sessions.map((s) => {
    const Icon = s.device.startsWith('Computador') ? Monitor : Smartphone;
    return (
      <li key={s.id} className="list-row">
        <Icon size={22} aria-hidden="true" />
        <span className="grow">
          <strong>{s.device}</strong>
          <span className="muted small block">{s.current ? 'Este aparelho, conectado agora' : `Último uso: ${dateTime(s.lastUsedAt)}`}</span>
        </span>
        {!s.current && (
          <button type="button" className="link-btn" onClick={() => api?.revokeSession(s.id).then(setSessions, (err) => setError(handleServerError(err)))}>
            Encerrar
          </button>
        )}
      </li>
    );
  });
}

function DeleteDataDialog({ store, onClose, onDone }: { store: ApolloStore; onClose: () => void; onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Dialog title="Excluir meus dados" onClose={onClose}>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const res = await store.deleteMyData(password);
          if (res.ok) onDone();
          else {
            setError(res.error ?? 'Não foi possível excluir.');
            setBusy(false);
          }
        }}
      >
        <p className="muted">Todos os treinos, cargas e check-ins serão apagados. Não é possível desfazer.</p>
        {store.isServerMode && <Field label="Confirme com sua senha" type="password" autoComplete="current-password" required value={password} onChange={setPassword} />}
        <ErrorText>{error}</ErrorText>
        <SubmitButton busy={busy} className="btn-danger">Excluir tudo</SubmitButton>
      </form>
    </Dialog>
  );
}

function LocalKeyDialog({ store, onClose }: { store: ApolloStore; onClose: () => void }) {
  const [key, setKey] = useState(store.localApiKey);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <Dialog title="Chave do Gemini" onClose={onClose}>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (key.trim()) {
            setBusy(true);
            const res = await testGeminiConnection(key, store.settings.selectedModel);
            setBusy(false);
            if (!res.ok) return setError(res.message);
          }
          store.setLocalApiKey(key.trim());
          onClose();
        }}
      >
        <p className="muted">A chave fica guardada neste navegador. Não use esta opção em um aparelho compartilhado.</p>
        <Field label="Chave" type="password" autoComplete="off" value={key} onChange={setKey} hint="Deixe vazio para remover." />
        <ErrorText>{error}</ErrorText>
        <SubmitButton busy={busy}>Testar e salvar</SubmitButton>
      </form>
    </Dialog>
  );
}
