import { useState } from 'react';
import { Lock } from 'lucide-react';
import { ErrorText, Field, NewPasswordForm, SubmitButton } from '../components/ui';
import { DEFAULT_SERVER_URL } from '../config';
import type { ApolloStore } from '../hooks/useApolloStore';

function Brand() {
  return (
    <div className="login-brand">
      <img src={`${import.meta.env.BASE_URL}apollo-emblem.webp`} alt="Emblema do Apollo" width={180} height={173} />
      <h1>APOLLO</h1>
    </div>
  );
}

export function LoginPage({ store }: { store: ApolloStore }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await store.login(username, password);
    if (!res.ok) {
      setError(res.error ?? 'Não foi possível entrar.');
      setBusy(false);
    }
  };

  return (
    <main className="auth">
      <Brand />
      {store.isServerMode ? (
        <>
          <p className="muted center">Entre para continuar seu treino.</p>
          <form className="stack" onSubmit={submit}>
            <Field label="Usuário" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={username} onChange={setUsername} />
            <Field label="Senha" type="password" autoComplete="current-password" required value={password} onChange={setPassword} />
            <ErrorText>{error || store.notice}</ErrorText>
            <SubmitButton busy={busy}>{busy ? 'Entrando' : 'Entrar'}</SubmitButton>
          </form>
          <p className="muted small">Primeiro acesso? Entre com a senha temporária que você recebeu. Em seguida o app pede uma senha nova.</p>
          <p className="muted small with-icon">
            <Lock size={18} aria-hidden="true" />
            Após 5 tentativas erradas, o acesso é bloqueado por 15 minutos.
          </p>
        </>
      ) : (
        <LocalStart store={store} />
      )}
      {!DEFAULT_SERVER_URL && <ServerSetup store={store} />}
    </main>
  );
}

function LocalStart({ store }: { store: ApolloStore }) {
  return (
    <div className="stack">
      <p className="muted center">Sem conta, seus dados ficam só neste aparelho.</p>
      {store.localProfiles.length ? (
        store.localProfiles.map((p) => (
          <button key={p.id} type="button" className="btn btn-primary" onClick={() => store.openLocalProfile(p.id)}>
            Continuar como {p.name}
          </button>
        ))
      ) : (
        <button type="button" className="btn btn-primary" onClick={() => store.openLocalProfile()}>
          Usar neste aparelho
        </button>
      )}
    </div>
  );
}

function ServerSetup({ store }: { store: ApolloStore }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  return (
    <details>
      <summary>{store.isServerMode ? 'Trocar ou remover o servidor' : 'Conectar a um servidor Apollo'}</summary>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!store.setServerUrl(url)) setError('Use o endereço do Apps Script: https://script.google.com/macros/s/.../exec');
        }}
      >
        <Field
          label="Endereço do servidor"
          type="url"
          inputMode="url"
          autoComplete="off"
          value={url}
          onChange={setUrl}
          hint={store.isServerMode ? 'Deixe vazio para usar o app sem conta.' : 'Use somente o endereço que o administrador passou para você.'}
        />
        <ErrorText>{error}</ErrorText>
        <button type="submit" className="btn btn-secondary">Salvar endereço</button>
      </form>
    </details>
  );
}

export function CreatePasswordPage({ store }: { store: ApolloStore }) {
  return (
    <main className="auth auth-top">
      <h1 className="title-lg">Crie sua senha</h1>
      <p className="muted">A senha que você usou é temporária ou curta demais. Escolha uma que só você conheça.</p>
      <NewPasswordForm
        username={store.currentUser?.username ?? ''}
        askCurrent={false}
        submitLabel="Salvar e entrar"
        onSubmit={async (next) => {
          const res = await store.changePassword(next);
          return res.ok ? undefined : res.error;
        }}
      />
      <button type="button" className="btn btn-ghost" onClick={() => void store.logout(true)}>Sair</button>
    </main>
  );
}
