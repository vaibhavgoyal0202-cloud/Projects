'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Props {
  id: string;
  redirectTo?: string;
}

export default function DeleteScenarioButton({ id, redirectTo }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const handleDelete = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: 'DELETE' });
      if (res.ok) {
        if (redirectTo) {
          router.push(redirectTo);
        } else {
          router.refresh();
        }
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      className="btn btn-danger"
      disabled={busy}
      onClick={handleDelete}
    >
      {busy ? 'Deleting…' : 'Delete'}
    </button>
  );
}
