'use client';

import { useRef, useState } from 'react';

interface Props {
  values: number[];
  onChange: (next: number[]) => void;
}

export default function TrafficComposer({ values, onChange }: Props) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const peak = Math.max(100, ...values);

  const setFromPointer = (clientX: number, clientY: number) => {
    const el = gridRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = Math.max(0, Math.min(0.9999, (clientX - rect.left) / rect.width));
    const hour = Math.floor(relX * 24);
    const relY = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
    const nextVal = Math.round(relY * Math.max(600, peak));
    const next = values.map((v, i) => (i === hour ? nextVal : v));
    onChange(next);
  };

  const scaleAll = (factor: number) => {
    onChange(values.map((v) => Math.max(0, Math.min(10_000, Math.round(v * factor)))));
  };

  return (
    <div className="composer-wrap">
      <div className="composer-actions">
        <span className="field-label">
          24-hour load shape <span className="mono" style={{ marginLeft: 6, color: 'var(--muted)' }}>(peak {Math.max(...values)} RPS)</span>
        </span>
        <div className="scale-btns">
          {[0.5, 1.5, 2].map((f) => (
            <button
              key={f}
              type="button"
              className="mini-btn"
              onClick={() => scaleAll(f)}
              title={`Multiply all 24 hours by ${f}×`}
            >
              {f}×
            </button>
          ))}
        </div>
      </div>

      <div
        ref={gridRef}
        className="composer-grid"
        role="group"
        aria-label="Interactive 24-hour traffic bar editor"
        onPointerDown={(e) => {
          setDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          setFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (dragging) setFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        {values.map((v, hr) => {
          const pct = Math.max(3, (v / peak) * 100);
          return (
            <div key={hr} className="composer-col" title={`${String(hr).padStart(2, '0')}:00 — ${v} RPS`}>
              <div className="composer-bar" style={{ height: `${pct}%` }} />
              <span className="composer-hr">{hr % 6 === 0 ? hr : ''}</span>
            </div>
          );
        })}
      </div>

      <p className="composer-hint">
        Click or drag directly across the bars to shape hourly requests per second.
      </p>
    </div>
  );
}
