'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import ReportView from '@/components/ReportView';
import TrafficComposer from '@/components/TrafficComposer';
import { WORKLOAD_PRESETS, type WorkloadPreset } from '@/data/pricing';
import { analyzeWorkload } from '@/lib/engine';

export default function Workbench() {
  const router = useRouter();
  const initial = WORKLOAD_PRESETS[0];

  const [activePreset, setActivePreset] = useState<string>(initial.id);
  const [name, setName] = useState('University Portal Launch');
  const [users, setUsers] = useState(initial.users);
  const [storageGb, setStorageGb] = useState(initial.storageGb);
  const [egressGb, setEgressGb] = useState(initial.egressGb);
  const [requiresOsAccess, setRequiresOsAccess] = useState(initial.requiresOsAccess);
  const [dataResidencyOnCampus, setDataResidencyOnCampus] = useState(
    initial.dataResidencyOnCampus
  );
  const [multiInstitution, setMultiInstitution] = useState(initial.multiInstitution);
  const [warmStandby, setWarmStandby] = useState(initial.warmStandby);
  const [hourlyRps, setHourlyRps] = useState<number[]>([...initial.hourlyRps]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const applyPreset = (preset: WorkloadPreset) => {
    setActivePreset(preset.id);
    setName(preset.label);
    setUsers(preset.users);
    setStorageGb(preset.storageGb);
    setEgressGb(preset.egressGb);
    setRequiresOsAccess(preset.requiresOsAccess);
    setDataResidencyOnCampus(preset.dataResidencyOnCampus);
    setMultiInstitution(preset.multiInstitution);
    setWarmStandby(preset.warmStandby);
    setHourlyRps([...preset.hourlyRps]);
    setError('');
  };

  const report = useMemo(
    () =>
      analyzeWorkload({
        name,
        users: Math.max(0, users),
        storageGb: Math.max(0, storageGb),
        egressGb: Math.max(0, egressGb),
        requiresOsAccess,
        dataResidencyOnCampus,
        multiInstitution,
        warmStandby,
        hourlyRps,
      }),
    [
      name,
      users,
      storageGb,
      egressGb,
      requiresOsAccess,
      dataResidencyOnCampus,
      multiInstitution,
      warmStandby,
      hourlyRps,
    ]
  );

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/scenarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          users,
          storageGb,
          egressGb,
          requiresOsAccess,
          dataResidencyOnCampus,
          multiInstitution,
          warmStandby,
          hourlyRps,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      const data = ct.includes('application/json') ? await res.json() : null;

      if (!res.ok) {
        setError(
          Array.isArray(data?.errors) && data.errors.length > 0
            ? data.errors.join(' ')
            : `Could not save scenario (HTTP ${res.status}).`
        );
        return;
      }

      if (data?.id) {
        router.push(`/scenarios/${data.id}`);
      } else {
        setError('Saved scenario response was missing an ID.');
      }
    } catch {
      setError('Network error while saving scenario.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="workbench">
      {/* Left Studio Controls */}
      <aside className="panel panel-sticky no-print" aria-label="Workload inputs">
        <div className="panel-head">
          <h2>Workload profile</h2>
          <span className="panel-note">Live recalculation</span>
        </div>

        <div className="preset-strip" aria-label="Preset traffic profiles">
          {WORKLOAD_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`chip${activePreset === preset.id ? ' active' : ''}`}
              onClick={() => applyPreset(preset)}
              title={preset.tagline}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="field">
          <label htmlFor="scenario-name">Scenario title</label>
          <input
            id="scenario-name"
            type="text"
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Semester Exam Portal"
          />
        </div>

        <div className="field">
          <label htmlFor="users-range">
            <span>Active seats / users</span>
            <span className="field-val">{users}</span>
          </label>
          <input
            id="users-range"
            type="range"
            min={0}
            max={1000}
            step={10}
            value={Math.min(1000, users)}
            onChange={(e) => setUsers(Number(e.target.value))}
          />
        </div>

        <div className="field-grid">
          <div className="field">
            <label htmlFor="users-num">Users</label>
            <input
              id="users-num"
              type="number"
              min={0}
              max={1000000}
              value={users}
              onChange={(e) => setUsers(Math.max(0, Math.round(Number(e.target.value) || 0)))}
            />
          </div>
          <div className="field">
            <label htmlFor="storage-num">Storage GB</label>
            <input
              id="storage-num"
              type="number"
              min={0}
              max={1000000}
              value={storageGb}
              onChange={(e) => setStorageGb(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>
          <div className="field">
            <label htmlFor="egress-num">Egress GB</label>
            <input
              id="egress-num"
              type="number"
              min={0}
              max={1000000}
              value={egressGb}
              onChange={(e) => setEgressGb(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>
        </div>

        <div className="toggles">
          <label className="toggle">
            <input
              type="checkbox"
              checked={requiresOsAccess}
              onChange={(e) => setRequiresOsAccess(e.target.checked)}
            />
            <span>
              <strong>Requires OS / root access</strong>
              <small>Restricts model selection to IaaS</small>
            </span>
          </label>

          <label className="toggle">
            <input
              type="checkbox"
              checked={dataResidencyOnCampus}
              onChange={(e) => setDataResidencyOnCampus(e.target.checked)}
            />
            <span>
              <strong>On-campus data residency</strong>
              <small>Routes to Private or Hybrid Cloud</small>
            </span>
          </label>

          <label className="toggle">
            <input
              type="checkbox"
              checked={multiInstitution}
              onChange={(e) => setMultiInstitution(e.target.checked)}
            />
            <span>
              <strong>Shared across institutions</strong>
              <small>Qualifies for Community Cloud</small>
            </span>
          </label>

          <label className="toggle">
            <input
              type="checkbox"
              checked={warmStandby}
              onChange={(e) => setWarmStandby(e.target.checked)}
            />
            <span>
              <strong>Enable warm standby</strong>
              <small>+1 reserved buffer unit to remove 1h lag</small>
            </span>
          </label>
        </div>

        <TrafficComposer
          values={hourlyRps}
          onChange={(next) => {
            setActivePreset('custom');
            setHourlyRps(next);
          }}
        />

        <div className="btn-row">
          <button type="button" className="btn" disabled={saving} onClick={handleSave}>
            {saving ? 'Saving to ledger…' : 'Save scenario to DB'}
          </button>
        </div>

        {error && (
          <div role="alert" className="error-box">
            {error}
          </div>
        )}
      </aside>

      {/* Live Output Report */}
      <div aria-live="polite">
        <ReportView report={report} scenarioName={name} />
      </div>
    </div>
  );
}
