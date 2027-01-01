import { useEffect, useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { ConfirmDialog, CopyBox, Dialog, ErrorText, Field, Segmented, SubmitButton } from '../components/ui';
import { DEFAULT_SERVER_URL } from '../config';
import type { ApolloStore } from '../hooks/useApolloStore';
import { pingServer, type ServerApi } from '../services/appsScriptService';
import { GEMINI_MODELS } from '../services/geminiService';
import type { AppUserAccount, SecurityEvent, UserRole } from '../types/apollo';
import { dateTime } from '../utils';

interface AdminProps {
  store: ApolloStore;
  api: ServerApi;
  onToast: (text: string) => void;
}

export function AdminPage(props: AdminProps) {
  const [tab, setTab] = useState<'people' | 'ai' | 'server'>('people');
  return (
    <div className="page">
      <h1 className="title-xl">Administração</h1>
      <Segmented
        label="Seção"
        value={tab}
        onChange={setTab}
        options={[{ id: 'people', label: 'Pessoas' }, { id: 'ai', label: 'IA' }, { id: 'server', label: 'Servidor' }]}
      />
      {tab === 'people' && <People {...props} />}
      {tab === 'ai' && <AiSettings {...props} />}
      {tab === 'server' && <Server {...props} />}
    </div>
  );
}

function status(u: AppUserAccount): { text: string; tone: string } {
  if (!u.active) return { text: 'Desativada', tone: 'off' };
  if (u.blocked) return { text: 'Bloqueada por 15 min', tone: 'bad' };
  if (!u.hasPassword) return { text: 'Sem senha, não consegue entrar', tone: 'bad' };
  if (u.mustChangePassword) return { text: 'Precisa criar senha', tone: 'warn' };
  return { text: 'Ativa', tone: 'ok' };
}

function People({ store, api, onToast }: AdminProps) {
  const [dialog, setDialog] = useState<'new' | AppUserAccount | null>(null);
  const [temp, setTemp] = useState<{ name: string; username: string; password: string } | null>(null);
  const [events, setEvents] = useState<SecurityEvent[] | null>(null);
  const [error, setError] = useState('');
  const { handleServerError, users } = store;

  useEffect(() => {
    let alive = true;
    api.admin.securityLog().then(
      (list) => alive && setEvents(list),
      (err) => alive && setError(handleServerError(err)),
    );
    return () => {
      alive = false;
    };
  }, [api, handleServerError, users]);

  return (
    <>
      <section className="card stack-sm">
        <div className="row-between wrap">
          <h2 className="title-md">Pessoas</h2>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setDialog('new')}>
            <Plus size={20} aria-hidden="true" />
            Convidar pessoa
          </button>
        </div>
        <table className="table">
          <thead><tr><th scope="col">Nome</th><th scope="col">Perfil</th><th scope="col">Situação</th><th scope="col">Último acesso</th><th><span className="sr-only">Ações</span></th></tr></thead>
          <tbody>
            {users.map((u) => {
              const s = status(u);
              return (
                <tr key={u.id}>
                  <th scope="row">{u.name}<span className="muted small block">{u.username}</span></th>
                  <td data-label="Perfil">{u.role === 'admin' ? 'Administrador' : 'Usuário'}</td>
                  <td data-label="Situação"><span className={`dot dot-${s.tone}`} aria-hidden="true" />{s.text}</td>
                  <td data-label="Último acesso">{dateTime(u.lastAccessAt) || 'Sem registro'}</td>
                  <td><button type="button" className="btn btn-secondary btn-sm" aria-label={`Gerenciar ${u.name}`} onClick={() => setDialog(u)}>Gerenciar</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="card stack-sm">
        <div className="row-between">
          <h2 className="title-md">Registro de segurança</h2>
          <span className="muted">Últimos 30 dias</span>
        </div>
        <ErrorText>{error}</ErrorText>
        {events?.length === 0 && <p className="muted">Nada registrado ainda.</p>}
        {!events && !error && <p className="muted">Carregando</p>}
        {events && events.length > 0 && (
          <table className="table">
            <thead><tr><th scope="col">O que aconteceu</th><th scope="col">Pessoa</th><th scope="col">Quando</th></tr></thead>
            <tbody>
              {events.map((e, i) => (
                <tr key={`${e.at}-${i}`}>
                  <th scope="row">{e.event}</th>
                  <td data-label="Pessoa">{e.person}{e.actor && e.actor !== e.person ? `, por ${e.actor}` : ''}</td>
                  <td data-label="Quando">{dateTime(e.at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {dialog && (
        <PersonDialog
          person={dialog === 'new' ? null : dialog}
          store={store}
          api={api}
          onToast={onToast}
          onClose={() => setDialog(null)}
          onTempPassword={(t) => {
            setDialog(null);
            setTemp(t);
          }}
        />
      )}
      {temp && (
        <Dialog title={`Senha temporária de ${temp.name}`} onClose={() => setTemp(null)}>
          <p className="muted">Envie o usuário <strong>{temp.username}</strong> e a senha abaixo. Ela aparece só agora e será trocada no primeiro acesso.</p>
          <CopyBox text={temp.password} />
          <button type="button" className="btn btn-primary" onClick={() => setTemp(null)}>Já enviei</button>
        </Dialog>
      )}
    </>
  );
}

function PersonDialog({ person, store, api, onClose, onToast, onTempPassword }: AdminProps & {
  person: AppUserAccount | null;
  onClose: () => void;
  onTempPassword: (t: { name: string; username: string; password: string }) => void;
}) {
  const [name, setName] = useState(person?.name ?? '');
  const [username, setUsername] = useState(person?.username ?? '');
  const [role, setRole] = useState<UserRole>(person?.role ?? 'user');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState<'reset' | 'delete' | null>(null);
  const isSelf = person?.id === store.currentUser?.id;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(store.handleServerError(err));
      setBusy(false);
    }
  };
  const done = (users: AppUserAccount[], text: string) => {
    store.setUsers(users);
    onToast(text);
    onClose();
  };

  if (person && confirm) {
    return confirm === 'reset' ? (
      <ConfirmDialog
        title={`Redefinir a senha de ${person.name}?`}
        text="A senha atual deixa de valer e todos os aparelhos dessa pessoa são desconectados."
        action="Redefinir senha"
        onClose={() => setConfirm(null)}
        onConfirm={() => void run(async () => {
          const res = await api.admin.resetPassword(person.id);
          store.setUsers(res.users);
          onTempPassword({ name: person.name, username: person.username, password: res.tempPassword });
        })}
      />
    ) : (
      <ConfirmDialog
        danger
        title={`Excluir ${person.name}?`}
        text="A conta e todos os treinos, cargas e medidas dessa pessoa serão apagados da planilha. Não é possível desfazer."
        action="Excluir conta e dados"
        onClose={() => setConfirm(null)}
        onConfirm={() => void run(async () => done((await api.admin.deleteUser(person.id)).users, 'Conta e dados excluídos.'))}
      />
    );
  }

  return (
    <Dialog title={person ? person.name : 'Convidar pessoa'} onClose={onClose}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            if (person) {
              done((await api.admin.updateUser({ userId: person.id, name, username, role })).users, 'Alterações salvas.');
              return;
            }
            const res = await api.admin.createUser({ name, username, role });
            store.setUsers(res.users);
            onTempPassword({ name, username: username.trim().toLowerCase(), password: res.tempPassword });
          });
        }}
      >
        <Field label="Nome" autoComplete="off" required maxLength={80} value={name} onChange={setName} />
        <Field label="Usuário" autoComplete="off" autoCapitalize="none" spellCheck={false} required maxLength={60} value={username} onChange={setUsername} hint="De 3 a 30 letras sem acento, números, ponto ou hífen." />
        {!isSelf && (
          <Segmented label="Perfil" value={role} onChange={setRole} options={[{ id: 'user', label: 'Usuário' }, { id: 'admin', label: 'Administrador' }]} />
        )}
        {!person && <p className="muted small">O app cria uma senha temporária para você enviar.</p>}
        <ErrorText>{error}</ErrorText>
        <SubmitButton busy={busy}>{person ? 'Salvar alterações' : 'Criar conta'}</SubmitButton>
        {person && !isSelf && (
          <>
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setConfirm('reset')}>Redefinir senha</button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={() => void run(async () => done((await api.admin.toggleUser(person.id)).users, person.active ? 'Conta desativada.' : 'Conta reativada.'))}
            >
              {person.active ? 'Desativar conta' : 'Reativar conta'}
            </button>
            <button type="button" className="btn btn-danger" disabled={busy} onClick={() => setConfirm('delete')}>Excluir conta e dados</button>
          </>
        )}
      </form>
    </Dialog>
  );
}

function AiSettings({ store, api, onToast }: AdminProps) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const save = async (patch: Parameters<ApolloStore['updateSettings']>[0]) => {
    const res = await store.updateSettings(patch);
    onToast(res.ok ? 'Configuração salva.' : res.error ?? 'Não foi possível salvar.');
  };
  return (
    <>
      <fieldset className="card stack-sm">
        <legend className="title-md">Modelo usado nos treinos</legend>
        {GEMINI_MODELS.map((m) => (
          <label key={m.id} className="radio-row">
            <input type="radio" name="model" checked={store.settings.selectedModel === m.id} onChange={() => void save({ selectedModel: m.id })} />
            <span>
              <strong>{m.label}</strong>
              <span className="muted small block">{m.description}</span>
              <span className="muted small block">{m.cost}</span>
            </span>
          </label>
        ))}
        <button
          type="button"
          className="btn btn-secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setResult(null);
            try {
              setResult({ ok: true, text: (await api.admin.testAi(store.settings.selectedModel)).message });
            } catch (err) {
              setResult({ ok: false, text: store.handleServerError(err) });
            }
            setBusy(false);
          }}
        >
          {busy && <Loader2 size={20} className="spin" aria-hidden="true" />}
          Testar a IA
        </button>
        {result && (result.ok ? <p role="status" className="accent">{result.text}</p> : <ErrorText>{result.text}</ErrorText>)}
        <p className="muted small">Cada pessoa pode gerar 10 treinos e analisar 6 fotos de refeição por dia. Os limites são ajustados nas propriedades do Apps Script.</p>
      </fieldset>
      <section className="card stack-sm">
        <label className="select-title">
          <span className="title-md">Lembrete de check-in</span>
          <select value={store.settings.checkInIntervalDays} onChange={(e) => void save({ checkInIntervalDays: Number(e.target.value) })}>
            <option value={7}>A cada 7 dias</option>
            <option value={14}>A cada 14 dias</option>
            <option value={30}>A cada 30 dias</option>
          </select>
        </label>
      </section>
    </>
  );
}

function Server({ store }: AdminProps) {
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const sync = { saved: 'Tudo salvo.', saving: 'Salvando agora.', error: `Há dados não salvos. ${store.syncError}` }[store.syncStatus];
  return (
    <section className="card stack-sm">
      <h2 className="title-md">Conexão</h2>
      <p className="muted">
        {DEFAULT_SERVER_URL
          ? 'O endereço do servidor já vem no site. Ninguém precisa configurar nada no aparelho.'
          : 'O servidor foi conectado só neste aparelho. Para valer para todos, defina VITE_APPS_SCRIPT_URL no GitHub e publique de novo.'}
      </p>
      <p>{sync}</p>
      <button
        type="button"
        className="btn btn-secondary"
        onClick={() => pingServer(store.serverUrl).then(
          (r) => setResult({ ok: true, text: r.message }),
          (err) => setResult({ ok: false, text: err.message }),
        )}
      >
        Testar conexão
      </button>
      {result && (result.ok ? <p role="status" className="accent">{result.text}</p> : <ErrorText>{result.text}</ErrorText>)}
    </section>
  );
}
