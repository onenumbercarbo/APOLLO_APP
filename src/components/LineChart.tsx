import { useState } from 'react';
import { fmt } from '../utils';

interface LineChartProps {
  points: { label: string; value: number }[];
  unit: string;
  name: string;
  /** Versão pequena, sem valores nem interação. */
  spark?: boolean;
}

export function LineChart({ points, unit, name, spark = false }: LineChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const w = spark ? 140 : 340;
  const h = spark ? 40 : 150;
  const pad = spark ? 7 : 12;
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const last = points.length - 1;
  const x = (i: number) => (last === 0 ? w / 2 : pad + (i * (w - 2 * pad)) / last);
  const y = (v: number) => (max === min ? h / 2 : pad + ((max - v) / (max - min)) * (h - 2 * pad));
  if (!points.length) return null;

  const shown = Math.min(active ?? last, last);
  const first = points[0];
  const summary = `${name}: de ${fmt(first.value)} ${unit} em ${first.label} para ${fmt(points[last].value)} ${unit} em ${points[last].label}`;
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const ratio = ((e.clientX - box.left) / box.width) * w;
    setActive(Math.min(Math.max(Math.round(((ratio - pad) / (w - 2 * pad)) * last), 0), last));
  };

  return (
    <figure className="chart">
      <svg
        role="img"
        aria-label={summary}
        viewBox={`0 0 ${w} ${h}`}
        {...(spark ? {} : { onPointerMove: pick, onPointerDown: pick, onPointerLeave: () => setActive(null) })}
      >
        {!spark && [max, min].map((v, i) => (
          <line key={i} x1={pad} x2={w - pad} y1={y(v)} y2={y(v)} className="chart-grid" />
        ))}
        {!spark && active !== null && <line x1={x(shown)} x2={x(shown)} y1={0} y2={h} className="chart-grid" />}
        <polyline points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')} className="chart-line" />
        <circle cx={x(shown)} cy={y(points[shown].value)} r={5} className="chart-dot" />
      </svg>
      {!spark && (
        <figcaption className="row-between muted small">
          {active === null ? (
            <>
              <span>{first.label}, {fmt(first.value)} {unit}</span>
              {last > 0 && <span>{points[last].label}, {fmt(points[last].value)} {unit}</span>}
            </>
          ) : (
            <strong className="text">{points[shown].label}: {fmt(points[shown].value)} {unit}</strong>
          )}
        </figcaption>
      )}
    </figure>
  );
}
