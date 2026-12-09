'use client';

import { useEffect, useState } from 'react';
import { useRetained } from '@/hooks/useRetained';
import { BottomSheet } from './BottomSheet';
import { ErrorText, SheetButton, TextField } from './ui';

interface InviterLimitSheetProps {
  /** The inviter being edited; null closes the sheet. */
  inviter: string | null;
  used: number;
  limit: number;
  onClose: () => void;
  onSave: (inviter: string, maxPax: number) => Promise<void>;
}

/** Sets how many pax one inviter may bring to this event. */
export function InviterLimitSheet({ inviter, used, limit, onClose, onSave }: InviterLimitSheetProps) {
  const shown = useRetained(inviter);
  const [value, setValue] = useState<number | ''>('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (inviter === null) return;
    setValue(limit > 0 ? limit : '');
    setError('');
  }, [inviter, limit]);

  if (!shown) return null;

  const save = async () => {
    const maxPax = value === '' ? 0 : value;
    if (maxPax < 0) {
      setError('Batas tidak boleh negatif.');
      return;
    }
    await onSave(shown, maxPax);
    onClose();
  };

  const next = value === '' ? 0 : value;

  return (
    <BottomSheet
      open={inviter !== null}
      onClose={onClose}
      title={`Batas pax ${shown}`}
      subtitle={`Terpakai ${used} pax${limit > 0 ? ` dari ${limit}` : ' · belum ada batas'}`}
    >
      <div className="space-y-4 pb-2">
        <TextField
          label="Maksimal pax"
          type="number"
          inputMode="numeric"
          min={0}
          placeholder="Kosong = tanpa batas"
          value={value}
          onChange={e => {
            const parsed = parseInt(e.target.value, 10);
            setValue(e.target.value === '' || isNaN(parsed) ? '' : parsed);
          }}
          onKeyDown={e => e.key === 'Enter' && save()}
          autoFocus
        />

        {next > 0 && next < used && (
          <p className="text-xs text-amber-400">
            Sudah ada {used} pax. Tamu yang ada tetap tersimpan, tapi {shown} tidak bisa menambah tamu lagi.
          </p>
        )}

        <ErrorText>{error}</ErrorText>

        <div className="flex gap-2">
          <SheetButton variant="primary" className="flex-1" onClick={save}>
            Simpan
          </SheetButton>
          <SheetButton variant="neutral" className="flex-1" onClick={onClose}>
            Batal
          </SheetButton>
        </div>
      </div>
    </BottomSheet>
  );
}
