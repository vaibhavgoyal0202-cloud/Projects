'use client';

import { useState } from 'react';
import { formatCompactInr, formatInr } from '@/lib/format';
import type { BreakEvenPoint } from '@/lib/types';

interface Props {
  curve: BreakEvenPoint[];
  crossoverMonth: number | null;
  currency: string;
}

export default function BreakEvenCurveChart({
  curve,
  crossoverMonth,
  currency,
}: Props) {
  const [hoverMonth, setHoverMonth] = useState<number | null>(null);

  const W = 720;
  const H = 265;
  const padL = 62;
  const padR = 18;
  const padT = 18;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const maxMonth = Math.max(1, curve[curve.length - 1]?.month ?? 36);

  const maxY = Math.max(
    10_000,
    ...curve.flatMap((p) => [p.cloud, p.onPrem, p.saas])
  );

  const x = (month: number) => padL + (month / maxMonth) * innerW;
  const y = (val: number) => padT + innerH - (val / maxY) * innerH;

  const pathFor = (key: 'cloud' | 'onPrem' | 'saas') =>
    curve
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.month).toFixed(1)},${y(p[key]).toFixed(1)}`)
      .join(' ');

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => maxY * t);
  const xTicks = [0, 6, 12, 18, 24, 30, 36].filter((m) => m <= maxMonth);
  const active = hoverMonth !== null ? curve[hoverMonth] : null;
  const slotW = innerW / maxMonth;

  const crossoverInWindow =
    crossoverMonth !== null && crossoverMonth >= 0 && crossoverMonth <= maxMonth
      ? curve[Math.round(crossoverMonth)]
      : null;

  return (
    <div className="chart-box">
      <div className="chart-legend">
        <span className="legend-item">
          <span className="swatch-line" style={{ background: '#33604e' }} />
          Best Cloud (cumulative)
        </span>
        <span className="legend-item">
          <span className="swatch-line" style={{ background: '#c14e36' }} />
          On-Premise (capex + upkeep)
        </span>
        <span className="legend-item">
          <span className="swatch-line" style={{ background: '#b97d1d' }} />
          SaaS (per-seat)
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="chart-svg"
        role="img"
        aria-label="36-month cumulative cost break-even curves comparing Cloud, On-Premise, and SaaS"
        onMouseLeave={() => setHoverMonth(null)}
      >
        {yTicks.map((tick, idx) => (
          <g key={idx}>
            <line
              x1={padL}
              x2={W - padR}
              y1={y(tick)}
              y2={y(tick)}
              stroke="#e5dccb"
              strokeWidth={1}
            />
            <text
              x={padL - 8}
              y={y(tick) + 4}
              textAnchor="end"
              fontSize={10.5}
              fill="#6c6458"
              fontFamily="IBM Plex Mono, monospace"
            >
              {formatCompactInr(tick, currency)}
            </text>
          </g>
        ))}

        <path d={pathFor('saas')} fill="none" stroke="#b97d1d" strokeWidth={2.2} strokeDasharray="5 4" />
        <path d={pathFor('onPrem')} fill="none" stroke="#c14e36" strokeWidth={2.5} />
        <path d={pathFor('cloud')} fill="none" stroke="#33604e" strokeWidth={2.7} />

        {crossoverInWindow && crossoverMonth !== null && (
          <g>
            <circle
              cx={x(crossoverMonth)}
              cy={y(crossoverInWindow.onPrem)}
              r={6}
              fill="#fffdf9"
              stroke="#1e1c18"
              strokeWidth={2.5}
            />
            <text
              x={Math.min(W - padR - 4, x(crossoverMonth) + 8)}
              y={Math.max(padT + 14, y(crossoverInWindow.onPrem) - 10)}
              fontSize={11}
              fontWeight={600}
              fill="#1e1c18"
              fontFamily="IBM Plex Mono, monospace"
            >
              BE: {crossoverMonth}m
            </text>
          </g>
        )}

        {active && (
          <g>
            <line
              x1={x(active.month)}
              x2={x(active.month)}
              y1={padT}
              y2={H - padB}
              stroke="#1e1c18"
              strokeWidth={1}
              strokeDasharray="3 3"
              opacity={0.45}
            />
            <circle cx={x(active.month)} cy={y(active.cloud)} r={4.5} fill="#33604e" />
            <circle cx={x(active.month)} cy={y(active.onPrem)} r={4.5} fill="#c14e36" />
            <circle cx={x(active.month)} cy={y(active.saas)} r={4} fill="#b97d1d" />
          </g>
        )}

        {xTicks.map((m) => (
          <text
            key={m}
            x={x(m)}
            y={H - 8}
            textAnchor="middle"
            fontSize={10.5}
            fill="#6c6458"
            fontFamily="IBM Plex Mono, monospace"
          >
            M{m}
          </text>
        ))}

        {curve.map((p) => (
          <rect
            key={`hit-${p.month}`}
            x={Math.max(padL, x(p.month) - slotW / 2)}
            y={padT}
            width={slotW}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHoverMonth(p.month)}
          />
        ))}
      </svg>

      {active && (
        <div
          className="chart-tooltip"
          style={active.month > 18 ? { left: 10 } : { right: 10 }}
        >
          <div>
            <strong>Month {active.month} cumulative spend</strong>
          </div>
          <div>Cloud: {formatInr(active.cloud, currency)}</div>
          <div>On-Premise: {formatInr(active.onPrem, currency)}</div>
          <div>SaaS: {formatInr(active.saas, currency)}</div>
        </div>
      )}
    </div>
  );
}
