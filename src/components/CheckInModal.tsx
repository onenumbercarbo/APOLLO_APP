import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { BodyCheckIn, UserProfile } from '../types/apollo';

interface CheckInModalProps {
  profile: UserProfile;
  previousCheckIn?: BodyCheckIn;
  onClose: () => void;
  onSave: (
    data: { weightKg: number; bodyFatPct: number; musclePct: number },
    recalibrateWithAi: boolean,
  ) => void;
}

export function CheckInModal({
  profile,
  previousCheckIn,
  onClose,
  onSave,
}: CheckInModalProps) {
  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [bodyFatPct, setBodyFatPct] = useState(String(profile.bodyFatPct));
  const [musclePct, setMusclePct] = useState(String(profile.musclePct));
  const [recalibrate, setRecalibrate] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(weightKg.replace(',', '.'));
    const bf = parseFloat(bodyFatPct.replace(',', '.'));
    const m = parseFloat(musclePct.replace(',', '.'));
    if (Number.isNaN(w) || Number.isNaN(bf) || Number.isNaN(m)) return;
    onSave(
      {
        weightKg: Number(w.toFixed(1)),
        bodyFatPct: Number(bf.toFixed(1)),
        musclePct: Number(m.toFixed(1)),
      },
      recalibrate,
    );
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="checkin-modal-title">
      <form className="modal-card" onSubmit={handleSubmit}>
        <div className="modal-header">
          <div>
            <div className="modal-title-row">
              <h2 id="checkin-modal-title" className="modal-title">
                Check-in Periódico Opcional
              </h2>
              <span className="tag tag-teal">Atualize quando quiser</span>
            </div>
            <p className="card-subtitle" style={{ marginTop: 6 }}>
              Informe seus dados atuais para acompanhar sua evolução de perto e calibrar os próximos treinos.
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div className="form-row-3" style={{ marginBottom: 16 }}>
          <div className="form-group">
            <label htmlFor="ci-weight" className="form-label">Peso (kg)</label>
            <input
              id="ci-weight"
              type="text"
              inputMode="decimal"
              className="input tabular"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
            />
            {previousCheckIn && (
              <span className="input-prev tabular">
                Anterior: {previousCheckIn.weightKg.toFixed(1).replace('.', ',')} kg
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="ci-fat" className="form-label">% de Gordura</label>
            <input
              id="ci-fat"
              type="text"
              inputMode="decimal"
              className="input tabular"
              value={bodyFatPct}
              onChange={(e) => setBodyFatPct(e.target.value)}
            />
            {previousCheckIn && (
              <span className="input-prev tabular">
                Anterior: {previousCheckIn.bodyFatPct.toFixed(1).replace('.', ',')}%
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="ci-muscle" className="form-label">% de Músculo</label>
            <input
              id="ci-muscle"
              type="text"
              inputMode="decimal"
              className="input tabular"
              value={musclePct}
              onChange={(e) => setMusclePct(e.target.value)}
            />
            {previousCheckIn && (
              <span className="input-prev tabular">
                Anterior: {previousCheckIn.musclePct.toFixed(1).replace('.', ',')}%
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          className="switch-row"
          style={{ width: '100%' }}
          onClick={() => setRecalibrate((prev) => !prev)}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: '0.86rem', fontWeight: 500 }}>
            <Sparkles size={16} style={{ color: 'var(--accent)' }} />
            Usar estes dados para recalibrar meu treino no Gerador
          </span>
          <span className={`switch-track ${recalibrate ? 'on' : ''}`}>
            <span className="switch-thumb" style={{ display: 'block' }} />
          </span>
        </button>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Pular por enquanto
          </button>
          <button type="submit" className="btn btn-primary">
            Salvar Check-in
          </button>
        </div>
      </form>
    </div>
  );
}
