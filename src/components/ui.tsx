import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Check, Copy, Eye, EyeOff, Loader2, X } from 'lucide-react';

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dialog-body">
        <header className="row-between">
          <h2 id={titleId} className="title-md">{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={22} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

interface ConfirmProps {
  title: string;
  text: string;
  action: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({ title, text, action, danger, onConfirm, onClose }: ConfirmProps) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="muted">{text}</p>
      <div className="btn-row">
        <button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button>
        <button
          type="button"
          className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
          onClick={() => {
            onClose();
            onConfirm();
          }}
        >
          {action}
        </button>
      </div>
    </Dialog>
  );
}

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}

export function Field({ label, value, onChange, hint, type = 'text', ...rest }: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <input
          id={id}
          type={isPassword && visible ? 'text' : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
          {...rest}
        />
        {isPassword && (
          <button type="button" className="icon-btn" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}>
            {visible ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        )}
      </div>
      {hint && <p id={`${id}-hint`} className="hint">{hint}</p>}
    </div>
  );
}

export function SubmitButton({ busy, children, className = 'btn-primary' }: { busy: boolean; children: ReactNode; className?: string }) {
  return (
    <button type="submit" className={`btn ${className}`} disabled={busy}>
      {busy && <Loader2 size={20} className="spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function ErrorText({ children }: { children?: ReactNode }) {
  return children ? <p className="error" role="alert">{children}</p> : null;
}

interface SegmentedProps<T extends string> {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}

export function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Choice({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="choice" aria-pressed={selected} onClick={onClick}>
      <span>{children}</span>
      {selected && <Check size={18} strokeWidth={3} aria-hidden="true" />}
    </button>
  );
}

const MIN_PASSWORD = 10;

/** Campos de senha nova com as regras visíveis. `onSubmit` devolve o erro, se houver. */
export function NewPasswordForm({ username, askCurrent, submitLabel, onSubmit }: {
  username: string;
  askCurrent: boolean;
  submitLabel: string;
  onSubmit: (next: string, current: string) => Promise<string | undefined>;
}) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const rules = [
    { text: `Pelo menos ${MIN_PASSWORD} caracteres`, ok: next.trim().length >= MIN_PASSWORD },
    { text: 'Não contém seu nome de usuário', ok: next.length > 0 && !next.toLowerCase().includes(username) },
  ];

  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (rules.some((r) => !r.ok)) return setError('A senha ainda não atende a todas as regras.');
        if (next !== repeat) return setError('As duas senhas estão diferentes.');
        setBusy(true);
        setError((await onSubmit(next, current)) ?? '');
        setBusy(false);
      }}
    >
      <input type="text" name="username" autoComplete="username" value={username} readOnly hidden />
      {askCurrent && (
        <Field label="Senha atual" type="password" autoComplete="current-password" required value={current} onChange={setCurrent} />
      )}
      <Field label="Nova senha" type="password" autoComplete="new-password" required maxLength={200} value={next} onChange={setNext} />
      <ul className="rules">
        {rules.map((r) => (
          <li key={r.text} className={r.ok ? 'ok' : ''}>
            <Check size={18} strokeWidth={3} aria-hidden="true" />
            {r.text}
            {r.ok && <span className="sr-only">, atendida</span>}
          </li>
        ))}
      </ul>
      <Field label="Repita a nova senha" type="password" autoComplete="new-password" required maxLength={200} value={repeat} onChange={setRepeat} />
      <ErrorText>{error}</ErrorText>
      <p className="muted small">Ao salvar, os outros aparelhos conectados serão desconectados.</p>
      <SubmitButton busy={busy}>{submitLabel}</SubmitButton>
    </form>
  );
}

export function CopyBox({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="copy-box">
      <code>{text}</code>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={() =>
          navigator.clipboard.writeText(text).then(
            () => setCopied(true),
            () => setCopied(false),
          )
        }
      >
        {copied ? <Check size={18} /> : <Copy size={18} />}
        {copied ? 'Copiado' : 'Copiar'}
      </button>
    </div>
  );
}
