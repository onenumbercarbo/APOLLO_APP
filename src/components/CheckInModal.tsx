import { useState } from 'react';
import { ChevronDown, ChevronUp, Sparkles, X } from 'lucide-react';
import type { BodyCheckIn, UserProfile } from '../types/apollo';

interface CheckInModalProps {
  profile: UserProfile;
  previousCheckIn?: BodyCheckIn;
  onClose: () => void;
  onSave: (
    data: Omit<BodyCheckIn, 'id' | 'date'>,
    recalibrate: boolean,
  ) => void;
}

function toOptNum(val: string): number | undefined {
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  const parsed = parseFloat(trimmed.replace(',', '.'));
  return Number.isNaN(parsed) ? undefined : Number(parsed.toFixed(2));
}

export function CheckInModal({
  profile,
  previousCheckIn,
  onClose,
  onSave,
}: CheckInModalProps) {
  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [bmi, setBmi] = useState(profile.bmi !== undefined ? String(profile.bmi) : '');
  const [bodyFatPct, setBodyFatPct] = useState(String(profile.bodyFatPct));
  const [fatWeightKg, setFatWeightKg] = useState(
    profile.fatWeightKg !== undefined ? String(profile.fatWeightKg) : '',
  );
  const [skeletalMusclePct, setSkeletalMusclePct] = useState(
    profile.skeletalMusclePct !== undefined ? String(profile.skeletalMusclePct) : '',
  );
  const [skeletalMuscleWeightKg, setSkeletalMuscleWeightKg] = useState(
    profile.skeletalMuscleWeightKg !== undefined ? String(profile.skeletalMuscleWeightKg) : '',
  );
  const [musclePct, setMusclePct] = useState(String(profile.musclePct));
  const [muscleWeightKg, setMuscleWeightKg] = useState(
    profile.muscleWeightKg !== undefined ? String(profile.muscleWeightKg) : '',
  );
  const [waterPct, setWaterPct] = useState(
    profile.waterPct !== undefined ? String(profile.waterPct) : '',
  );
  const [waterWeightKg, setWaterWeightKg] = useState(
    profile.waterWeightKg !== undefined ? String(profile.waterWeightKg) : '',
  );
  const [visceralFat, setVisceralFat] = useState(
    profile.visceralFat !== undefined ? String(profile.visceralFat) : '',
  );
  const [showAll, setShowAll] = useState(true);
  const [recalibrate, setRecalibrate] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const w = toOptNum(weightKg);
    const bf = toOptNum(bodyFatPct);
    const m = toOptNum(musclePct);
    if (w === undefined || bf === undefined || m === undefined) return;

    onSave(
      {
        weightKg: w,
        bodyFatPct: bf,
        musclePct: m,
        bmi: toOptNum(bmi),
        fatWeightKg: toOptNum(fatWeightKg),
        skeletalMusclePct: toOptNum(skeletalMusclePct),
        skeletalMuscleWeightKg: toOptNum(skeletalMuscleWeightKg),
        muscleWeightKg: toOptNum(muscleWeightKg),
        waterPct: toOptNum(waterPct),
        waterWeightKg: toOptNum(waterWeightKg),
        visceralFat: toOptNum(visceralFat),
      },
      recalibrate,
    );
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="checkin-modal-title">
      <form
        className="modal-card"
        style={{ maxWidth: 640, maxHeight: '92vh', overflowY: 'auto' }}
        onSubmit={handleSubmit}
      >
        <div className="modal-header">
          <div>
            <div className="modal-title-row">
              <h2 id="checkin-modal-title" className="modal-title">
                Check-in Periódico Opcional
              </h2>
              <span className="tag tag-teal">Atualize quando quiser</span>
            </div>
            <p className="card-subtitle" style={{ marginTop: 6 }}>
              Informe suas métricas corporais para acompanhar a evolução e calibrar os próximos treinos.
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div className="form-row-3" style={{ marginBottom: 12 }}>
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
            <label htmlFor="ci-fat" className="form-label">Gordura (%)</label>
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
            <label htmlFor="ci-muscle" className="form-label">Registro massa musc. (%)</label>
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
          className="btn btn-ghost btn-sm"
          style={{ marginBottom: 10, paddingLeft: 0 }}
          onClick={() => setShowAll((s) => !s)}
        >
          {showAll ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          {showAll ? 'Ocultar métricas de bioimpedância' : 'Mostrar todas as métricas (IMC, água, visceral...)'}
        </button>

        {showAll && (
          <div className="form-stack" style={{ gap: 10, marginBottom: 16 }}>
            <div className="form-row-3">
              <div className="form-group">
                <label htmlFor="ci-bmi" className="form-label">IMC</label>
                <input id="ci-bmi" type="text" inputMode="decimal" className="input tabular" placeholder="24.9" value={bmi} onChange={(e) => setBmi(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="ci-fat-kg" className="form-label">Peso gordura (kg)</label>
                <input id="ci-fat-kg" type="text" inputMode="decimal" className="input tabular" placeholder="15.5" value={fatWeightKg} onChange={(e) => setFatWeightKg(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="ci-visceral" className="form-label">Gordura visceral</label>
                <input id="ci-visceral" type="text" inputMode="decimal" className="input tabular" placeholder="10.5" value={visceralFat} onChange={(e) => setVisceralFat(e.target.value)} />
              </div>
            </div>

            <div className="form-row-3">
              <div className="form-group">
                <label htmlFor="ci-skel-pct" className="form-label">M. esquelética (%)</label>
                <input id="ci-skel-pct" type="text" inputMode="decimal" className="input tabular" placeholder="40.6" value={skeletalMusclePct} onChange={(e) => setSkeletalMusclePct(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="ci-skel-kg" className="form-label">Peso m. esquelética (kg)</label>
                <input id="ci-skel-kg" type="text" inputMode="decimal" className="input tabular" placeholder="28.5" value={skeletalMuscleWeightKg} onChange={(e) => setSkeletalMuscleWeightKg(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="ci-muscle-kg" className="form-label">Peso massa musc. (kg)</label>
                <input id="ci-muscle-kg" type="text" inputMode="decimal" className="input tabular" placeholder="51.9" value={muscleWeightKg} onChange={(e) => setMuscleWeightKg(e.target.value)} />
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="ci-water-pct" className="form-label">Água (%)</label>
                <input id="ci-water-pct" type="text" inputMode="decimal" className="input tabular" placeholder="55.1" value={waterPct} onChange={(e) => setWaterPct(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="ci-water-kg" className="form-label">Peso da água (kg)</label>
                <input id="ci-water-kg" type="text" inputMode="decimal" className="input tabular" placeholder="38.7" value={waterWeightKg} onChange={(e) => setWaterWeightKg(e.target.value)} />
              </div>
            </div>
          </div>
        )}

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
