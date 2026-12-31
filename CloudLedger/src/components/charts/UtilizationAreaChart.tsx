'use client';

import { useState } from 'react';
import type { HourlyPoint } from '@/lib/types';

interface Props {
  series: HourlyPoint[];
  fixedCapacityRps: number;
}

export default function UtilizationAreaChart({ series, fixedCapacityRps }: Props) {
  const [hoverHour, setHoverHour] = useState<number | null>(null);

  const W = 720;
  const H = 265;
  const padL = 48;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const maxY = Math.max(
    20,
    fixedCapacityRps,
    ...series.map((p) => p.demandRps),
    ...series.map((p) => p.capacityRps)
  );

  const x = (hour: number) => padL + (hour / 23) * innerW;
  const y = (val: number) => padT + innerH - (val / maxY) * innerH;

  const demandPath = series
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.hour).toFixed(1)},${y(p.demandRps).toFixed(1)}`)
    .join(' ');

  const demandArea = `${demandPath} L${x(23).toFixed(1)},${y(0).toFixed(1)} L${x(0).toFixed(1)},${y(0).toFixed(1)} Z`;

  const capPath = series
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.hour).toFixed(1)},${y(p.capacityRps).toFixed(1)}`)
    .join(' ');

  const servedPath = series
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.hour).toFixed(1)},${y(p.servedRps).toFixed(1)}`)
    .join(' ');

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxY * t));
  const activePoint = hoverHour !== null ? series[hoverHour] : null;
  const slotW = innerW / 23;

  return (
    <div className="chart-box">
      <div className="chart-legend">
        <span className="legend-item">
          <span className="swatch-line" style={{ background: '#c14e36' }} />
          Demand (RPS)
        </span>
        <span className="legend-item">
          <span className="swatch-line" style={{ background: '#33604e' }} />
          Active capacity
        </span>
        <span className="legend-item">
          <span className="swatch-line" style={{ borderTop: '2.5px dashed #1e1c18' }} />
          Fixed peak ceiling ({fixedCapacityRps} RPS)
        </span>
        <span className="legend-item">
          <span className="swatch" style={{ background: 'rgba(193, 78, 54, 0.24)' }} />
          Shortfall zone
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="chart-svg"
        role="img"
        aria-label="24-hour demand, provisioned capacity, and shortfall chart"
        onMouseLeave={() => setHoverHour(null)}
      >
        {/* Grid lines */}
        {yTicks.map((tick) => (
          <g key={tick}>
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
              {tick}
            </text>
          </g>
        ))}

        {/* Soft demand fill */}
        <path d={demandArea} fill="rgba(193, 78, 54, 0.09)" />

        {/* Shortfall bands */}
        {series.map((p) =>
          p.unservedRps > 0 ? (
            <rect
              key={`sf-${p.hour}`}
              x={Math.max(padL, x(p.hour) - slotW / 2)}
              y={y(p.demandRps)}
              width={Math.min(slotW, W - padR - Math.max(padL, x(p.hour) - slotW / 2))}
              height={Math.max(2, y(p.capacityRps) - y(p.demandRps))}
              fill="rgba(193, 78, 54, 0.26)"
            />
          ) : null
        )}

        {/* Fixed peak dashed line */}
        <line
          x1={padL}
          x2={W - padR}
          y1={y(fixedCapacityRps)}
          y2={y(fixedCapacityRps)}
          stroke="#1e1c18"
          strokeWidth={1.75}
          strokeDasharray="6 5"
          opacity={0.7}
        />

        {/* Active capacity and demand lines */}
        <path d={capPath} fill="none" stroke="#33604e" strokeWidth={2.5} />
        <path d={servedPath} fill="none" stroke="#b97d1d" strokeWidth={1.6} opacity={0.75} />
        <path d={demandPath} fill="none" stroke="#c14e36" strokeWidth={2.5} />

        {/* Hover crosshair */}
        {activePoint && (
          <g>
            <line
              x1={x(activePoint.hour)}
              x2={x(activePoint.hour)}
              y1={padT}
              y2={H - padB}
              stroke="#1e1c18"
              strokeWidth={1}
              strokeDasharray="3 3"
              opacity={0.5}
            />
            <circle cx={x(activePoint.hour)} cy={y(activePoint.demandRps)} r={4.5} fill="#c14e36" />
            <circle cx={x(activePoint.hour)} cy={y(activePoint.capacityRps)} r={4.5} fill="#33604e" />
          </g>
        )}

        {/* X axis ticks */}
        {[0, 3, 6, 9, 12, 15, 18, 21, 23].map((hr) => (
          <text
            key={hr}
            x={x(hr)}
            y={H - 8}
            textAnchor="middle"
            fontSize={10.5}
            fill="#6c6458"
            fontFamily="IBM Plex Mono, monospace"
          >
            {String(hr).padStart(2, '0')}:00
          </text>
        ))}

        {/* Invisible hover zones */}
        {series.map((p) => (
          <rect
            key={`hit-${p.hour}`}
            x={Math.max(padL, x(p.hour) - slotW / 2)}
            y={padT}
            width={slotW}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHoverHour(p.hour)}
          />
        ))}
      </svg>

      {activePoint && (
        <div
          className="chart-tooltip"
          style={
            activePoint.hour > 13
              ? { left: 10 }
              : { right: 10 }
          }
        >
          <div>
            <strong>Hour {String(activePoint.hour).padStart(2, '0')}:00</strong> ·{' '}
            {activePoint.activeInstances} active unit(s) (needed {activePoint.neededInstances})
          </div>
          <div>
            Demand: {activePoint.demandRps} RPS · Capacity: {activePoint.capacityRps} RPS
          </div>
          <div>
            Util: {activePoint.utilizationPct}%
            {activePoint.unservedRps > 0
              ? ` · Shortfall: ${activePoint.unservedRps} RPS`
              : ' · Healthy'}
          </div>
        </div>
      )}
    </div>
  );
}
