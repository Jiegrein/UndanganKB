'use client';

import { useEffect, useState } from 'react';
import { BottomSheet } from './BottomSheet';
import { ErrorText, SheetButton, TextField } from './ui';

interface CreateGroupSheetProps {
  open: boolean;
  onClose: () => void;
  selectedCount: number;
  onCreate: (name: string) => Promise<string | null>;
}

export function CreateGroupSheet({ open, onClose, selectedCount, onCreate }: CreateGroupSheetProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  // Held so the subtitle does not blink to zero as the selection clears on success.
  const [count, setCount] = useState(selectedCount);

  useEffect(() => {
    if (!open) return;
    setName('');
    setError('');
    setCount(selectedCount);
  }, [open, selectedCount]);

  const create = async () => {
    if (!name.trim()) {
      setError('Nama grup belum diisi.');
      return;
    }
    const failure = await onCreate(name.trim());
    if (failure) {
      setError(failure);
      return;
    }
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Buat Grup Baru"
      subtitle={`${count} tamu dipilih`}
    >
      <div className="space-y-4 pb-2">
        <TextField
          label="Nama grup"
          placeholder="Misal: Keluarga Papa"
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && create()}
          autoFocus
        />
        <ErrorText>{error}</ErrorText>
        <div className="flex gap-2">
          <SheetButton variant="primary" className="flex-1" onClick={create}>
            Buat
          </SheetButton>
          <SheetButton variant="neutral" className="flex-1" onClick={onClose}>
            Batal
          </SheetButton>
        </div>
      </div>
    </BottomSheet>
  );
}
