'use client';

import { useState } from 'react';
import { formatCompactInr, formatInr } from '@/lib/format';
import type { CostPlan } from '@/lib/types';

interface Props {
  plans: CostPlan[];
  currency: string;
}

export default function CostBarChart({ plans, currency }: Props) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const rowH = 38;
  const padL = 200;
  const padR = 78;
  const padT = 14;
  const padB = 22;
  const W = 720;
  const innerW = W - padL - padR;
  const H = padT + plans.length * rowH + padB;

  const maxVal = Math.max(100, ...plans.map((p) => p.totalCost));
  const hovered = plans.find((p) => p.id === hoveredId) ?? null;

  return (
    <div className="chart-box">
      <div className="chart-legend">
        <span className="legend-item">
          <span className="swatch" style={{ background: '#33604e' }} />
          Recommended compute
        </span>
        <span className="legend-item">
          <span className="swatch" style={{ background: '#1e1c18' }} />
          Other compute
        </span>
        <span className="legend-item">
          <span className="swatch" style={{ background: '#c98a2c' }} />
          Storage &amp; egress
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="chart-svg"
        role="img"
        aria-label="Stacked horizontal bar chart comparing monthly compute and data costs across plans"
        onMouseLeave={() => setHoveredId(null)}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const x = padL + t * innerW;
          return (
            <g key={t}>
              <line
                x1={x}
                x2={x}
                y1={padT - 4}
                y2={H - padB}
                stroke="#e5dccb"
                strokeWidth={1}
              />
              <text
                x={x}
                y={H - 6}
                textAnchor="middle"
                fontSize={10.5}
                fill="#6c6458"
                fontFamily="IBM Plex Mono, monospace"
              >
                {formatCompactInr(maxVal * t, currency)}
              </text>
            </g>
          );
        })}

        {plans.map((plan, idx) => {
          const y = padT + idx * rowH;
          const barY = y + 9;
          const barH = 18;
          const computeW = (plan.computeCost / maxVal) * innerW;
          const dataW = (plan.dataCost / maxVal) * innerW;
          const totalW = computeW + dataW;
          const isHovered = hoveredId === plan.id;
          const computeFill = plan.isRecommended
            ? '#33604e'
            : plan.eligible
              ? '#1e1c18'
              : '#9b9284';

          return (
            <g
              key={plan.id}
              onMouseEnter={() => setHoveredId(plan.id)}
              style={{ cursor: 'pointer' }}
            >
              {isHovered && (
                <rect
                  x={4}
                  y={y + 2}
                  width={W - 8}
                  height={rowH - 4}
                  rx={6}
                  fill="#f2e9da"
                />
              )}

              <text
                x={padL - 10}
                y={barY + 12}
                textAnchor="end"
                fontSize={12}
                fontWeight={plan.isRecommended ? 600 : 400}
                fill={plan.eligible ? '#1e1c18' : '#7b7265'}
              >
                {plan.family} · {plan.title.replace(/\s*\([^)]*\)/, '')}
              </text>

              <rect
                x={padL}
                y={barY}
                width={Math.max(2, computeW)}
                height={barH}
                rx={plan.dataCost > 0 ? 0 : 4}
                fill={computeFill}
                opacity={isHovered ? 1 : 0.92}
              />

              {plan.dataCost > 0 && (
                <rect
                  x={padL + computeW}
                  y={barY}
                  width={Math.max(2, dataW)}
                  height={barH}
                  fill="#c98a2c"
                  opacity={isHovered ? 1 : 0.92}
                />
              )}

              <text
                x={padL + totalW + 8}
                y={barY + 13}
                fontSize={11.5}
                fontWeight={plan.isRecommended ? 600 : 500}
                fill="#1e1c18"
                fontFamily="IBM Plex Mono, monospace"
              >
                {formatInr(plan.totalCost, currency)}
              </text>
            </g>
          );
        })}
      </svg>

      {hovered && (
        <div className="chart-tooltip" style={{ right: 8 }}>
          <div>
            <strong>{hovered.family}</strong> — {hovered.title}
          </div>
          <div>
            Compute: {formatInr(hovered.computeCost, currency)} · Data:{' '}
            {formatInr(hovered.dataCost, currency)}
          </div>
          <div>
            Total: <strong>{formatInr(hovered.totalCost, currency)}/mo</strong>
            {!hovered.eligible ? ' (Excluded by constraint)' : ''}
          </div>
        </div>
      )}
    </div>
  );
}
